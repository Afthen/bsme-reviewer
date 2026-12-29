import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
export const RESERVED_BRANCHES = new Set([
    "main",
    "ai/operating-system",
    "conversation/continuous-improvement",
    "pending-aggregates-quiz-bee"
]);
const API_VERSION = "2022-11-28";
const PAGE_SIZE = 100;
function belongsToRepository(repoObject, repository) {
    return repoObject?.full_name?.toLowerCase() === repository.toLowerCase();
}
function isMergedPullRequest(pull, repository) {
    return pull?.state === "closed"
        && Boolean(pull.merged_at)
        && belongsToRepository(pull.head?.repo, repository)
        && belongsToRepository(pull.base?.repo, repository)
        && typeof pull.head?.ref === "string"
        && typeof pull.base?.ref === "string"
        && typeof pull.head?.sha === "string";
}
function hasOpenDependency(openPulls, branchName, repository) {
    return openPulls.some(pull => {
        if (pull?.state !== "open")
            return false;
        const isOpenHead = pull.head?.ref === branchName
            && belongsToRepository(pull.head?.repo, repository);
        const isOpenBase = pull.base?.ref === branchName
            && belongsToRepository(pull.base?.repo, repository);
        return isOpenHead || isOpenBase;
    });
}
/**
 * A merged PR to main is integrated directly. For stacked PRs, follow the
 * chain of merged PR bases toward main, requiring each parent PR to have
 * merged no earlier than the child PR. This is intentionally conservative:
 * unresolved, cyclic, foreign-repository, or ambiguous chains are retained.
 */
function isIntegratedIntoDefaultBranch(pull, mergedByHead, repository, defaultBranch, ancestorPairs, visited = new Set()) {
    const baseRef = pull.base?.ref;
    if (!baseRef || !belongsToRepository(pull.base?.repo, repository))
        return false;
    if (baseRef === defaultBranch)
        return true;
    if (visited.has(baseRef))
        return false;
    const nextVisited = new Set(visited);
    nextVisited.add(baseRef);
    const childMergeTime = Date.parse(pull.merged_at);
    if (!Number.isFinite(childMergeTime))
        return false;
    const parentPulls = mergedByHead.get(baseRef) ?? [];
    return parentPulls.some(parent => {
        const parentMergeTime = Date.parse(parent.merged_at);
        const childMergeCommit = pull.merge_commit_sha;
        const parentHeadSha = parent.head?.sha;
        const ancestryKey = `${childMergeCommit}...${parentHeadSha}`;
        return Number.isFinite(parentMergeTime)
            && parentMergeTime >= childMergeTime
            && Boolean(childMergeCommit && parentHeadSha && ancestorPairs.has(ancestryKey))
            && isIntegratedIntoDefaultBranch(parent, mergedByHead, repository, defaultBranch, ancestorPairs, nextVisited);
    });
}
/**
 * Return the commit ancestry comparisons needed to validate merged stacked PRs.
 * A missing merge commit or parent head is intentionally not considered proof.
 */
export function collectStackedAncestryPairs(pulls, repository, defaultBranch = "main") {
    const merged = pulls.filter(pull => isMergedPullRequest(pull, repository));
    const pairs = new Map();
    for (const child of merged) {
        if (child.base.ref === defaultBranch || !child.merge_commit_sha)
            continue;
        for (const parent of merged) {
            if (parent.head.ref !== child.base.ref || !parent.head.sha)
                continue;
            const childTime = Date.parse(child.merged_at);
            const parentTime = Date.parse(parent.merged_at);
            if (!Number.isFinite(childTime) || !Number.isFinite(parentTime) || parentTime < childTime)
                continue;
            const key = `${child.merge_commit_sha}...${parent.head.sha}`;
            pairs.set(key, { ancestor: child.merge_commit_sha, descendant: parent.head.sha });
        }
    }
    return [...pairs.values()];
}
/** Pure planner: returns candidates and explicit retention reasons. */
export function buildCleanupPlan({ branches, pulls, repository, defaultBranch = "main", reservedBranches = RESERVED_BRANCHES, ancestorPairs = new Set() }) {
    if (!Array.isArray(branches) || !Array.isArray(pulls)) {
        throw new TypeError("branches and pulls must be arrays");
    }
    if (!repository || !defaultBranch) {
        throw new TypeError("repository and defaultBranch are required");
    }
    const openPulls = pulls.filter(pull => pull?.state === "open");
    const mergedByHead = new Map();
    for (const pull of pulls.filter(p => isMergedPullRequest(p, repository))) {
        const items = mergedByHead.get(pull.head.ref) ?? [];
        items.push(pull);
        mergedByHead.set(pull.head.ref, items);
    }
    const candidates = [];
    const retained = [];
    const seenNames = new Set();
    for (const branch of branches) {
        const name = branch?.name;
        const sha = branch?.commit?.sha;
        if (!name || !sha || seenNames.has(name))
            continue;
        seenNames.add(name);
        let reason = null;
        if (name === defaultBranch || reservedBranches.has(name) || name.startsWith("ai/")) {
            reason = "reserved long-lived branch";
        }
        else if (branch.protected === true) {
            reason = "GitHub reports branch protection";
        }
        else if (hasOpenDependency(openPulls, name, repository)) {
            reason = "referenced by an open PR (head or base)";
        }
        else {
            const mergedPulls = mergedByHead.get(name) ?? [];
            const exactHeadPulls = mergedPulls.filter(pull => pull.head.sha === sha);
            if (exactHeadPulls.length === 0) {
                reason = mergedPulls.length > 0
                    ? "current branch tip differs from every merged PR head"
                    : "no merged same-repository PR found for this branch";
            }
            else {
                const integratedPull = exactHeadPulls.find(pull => isIntegratedIntoDefaultBranch(pull, mergedByHead, repository, defaultBranch, ancestorPairs));
                if (!integratedPull) {
                    reason = "merged PR target is not verified as integrated into the default branch";
                }
                else {
                    candidates.push({
                        name,
                        sha,
                        pullNumber: integratedPull.number ?? null,
                        mergedAt: integratedPull.merged_at,
                        base: integratedPull.base.ref
                    });
                }
            }
        }
        if (reason)
            retained.push({ name, sha, reason });
    }
    candidates.sort((a, b) => a.name.localeCompare(b.name));
    retained.sort((a, b) => a.name.localeCompare(b.name));
    return { candidates, retained };
}
async function apiGet(path, { allowNotFound = false } = {}) {
    const token = process.env.GITHUB_TOKEN;
    const apiUrl = (process.env.GITHUB_API_URL || "https://api.github.com").replace(/\/$/, "");
    if (!token)
        throw new Error("GITHUB_TOKEN is required");
    const response = await fetch(`${apiUrl}${path}`, {
        headers: {
            Accept: "application/vnd.github+json",
            Authorization: `Bearer ${token}`,
            "X-GitHub-Api-Version": API_VERSION
        }
    });
    if (allowNotFound && response.status === 404)
        return null;
    if (!response.ok) {
        const body = await response.text();
        throw new Error(`GitHub API ${response.status} for ${path}: ${body.slice(0, 1000)}`);
    }
    return response.json();
}
async function listAllPages(path) {
    const results = [];
    for (let page = 1;; page += 1) {
        const separator = path.includes("?") ? "&" : "?";
        const batch = await apiGet(`${path}${separator}per_page=${PAGE_SIZE}&page=${page}`);
        if (!Array.isArray(batch))
            throw new Error(`Expected an array from ${path}`);
        results.push(...batch);
        if (batch.length < PAGE_SIZE)
            return results;
    }
}
function formatList(items, formatter) {
    if (items.length === 0)
        return "- None";
    return items.map(item => `- ${formatter(item)}`).join("\n");
}
function writeSummary({ repository, defaultBranch, mode, plan, selected, previewed, deleted, skipped, failures }) {
    const lines = [
        "# Merged branch cleanup",
        "",
        `- Repository: \`${repository}\``,
        `- Default branch: \`${defaultBranch}\``,
        `- Mode: **${mode}**`,
        `- Verified candidates: **${plan.candidates.length}**`,
        `- Selected for this run: **${selected.length}**`,
        `- Would delete in preview: **${previewed.length}**`,
        `- Deleted: **${deleted.length}**`,
        `- Skipped at execution: **${skipped.length}**`,
        `- Errors: **${failures.length}**`,
        "",
        "## Preview candidates",
        formatList(previewed, item => `\`${item.name}\` (PR #${item.pullNumber ?? "unknown"}, ${item.sha.slice(0, 12)})`),
        "",
        "## Deleted branches",
        formatList(deleted, item => `${item.name} (PR #${item.pullNumber ?? "unknown"}, ${item.sha.slice(0, 12)})`),
        "",
        "## Verified candidates not deleted",
        formatList(skipped, item => `${item.name}: ${item.reason}`),
        "",
        "## Retained branches",
        formatList(plan.retained, item => `${item.name}: ${item.reason}`),
        "",
        "## Errors",
        formatList(failures, item => `${item.name}: ${item.reason}`),
        ""
    ];
    const summary = lines.join("\n");
    console.log(summary);
    if (process.env.GITHUB_STEP_SUMMARY)
        appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`, "utf8");
}
export function guardedDeleteArguments(candidate, remote = "origin") {
    const ref = `refs/heads/${candidate.name}`;
    const lease = `--force-with-lease=${ref}:${candidate.sha}`;
    return ["push", "--porcelain", lease, remote, `:${ref}`];
}
function executeGuardedDelete(candidate) {
    const result = spawnSync("git", guardedDeleteArguments(candidate), {
        encoding: "utf8",
        timeout: 30_000
    });
    if (result.error)
        throw result.error;
    return {
        status: result.status,
        stdout: result.stdout ?? "",
        stderr: result.stderr ?? ""
    };
}
function isExpectedDeletionRejection(output) {
    return /stale info|protected branch|protected by|denyDeletes|denying deletion|hook declined|GH013|pre-receive hook declined/i.test(output);
}
async function run() {
    const repository = process.env.GITHUB_REPOSITORY;
    const eventName = process.env.GITHUB_EVENT_NAME;
    const eventRef = process.env.GITHUB_REF;
    if (!repository || !eventName)
        throw new Error("GITHUB_REPOSITORY and GITHUB_EVENT_NAME are required");
    const [repoInfo, branches, pulls] = await Promise.all([
        apiGet(`/repos/${repository}`),
        listAllPages(`/repos/${repository}/branches`),
        listAllPages(`/repos/${repository}/pulls?state=all`)
    ]);
    const defaultBranch = repoInfo.default_branch;
    const ancestryPairs = collectStackedAncestryPairs(pulls, repository, defaultBranch);
    const ancestorPairs = new Set();
    // Ask GitHub to prove that a stacked PR's merge commit is in the parent's
    // final PR head. An unavailable comparison fails closed and retains the ref.
    for (const pair of ancestryPairs) {
        try {
            const comparison = await apiGet(`/repos/${repository}/compare/${pair.ancestor}...${pair.descendant}`);
            if (comparison.status === "ahead" || comparison.status === "identical") {
                ancestorPairs.add(`${pair.ancestor}...${pair.descendant}`);
            }
        }
        catch (error) {
            console.warn(`Could not verify stacked ancestry ${pair.ancestor}...${pair.descendant}: ${error.message}`);
        }
    }
    const plan = buildCleanupPlan({ branches, pulls, repository, defaultBranch, ancestorPairs });
    let candidates = plan.candidates;
    let mode = "DELETE";
    let dryRun = false;
    if (eventName === "workflow_dispatch") {
        if (eventRef !== `refs/heads/${defaultBranch}`) {
            throw new Error(`Manual cleanup must run from the default branch (${defaultBranch}); got ${eventRef}`);
        }
        dryRun = process.env.MANUAL_DRY_RUN !== "false";
        mode = dryRun ? "DRY RUN" : "DELETE";
    }
    else if (eventName === "pull_request") {
        const eventPath = process.env.GITHUB_EVENT_PATH;
        if (!eventPath)
            throw new Error("GITHUB_EVENT_PATH is required for pull_request events");
        const event = JSON.parse(readFileSync(eventPath, "utf8"));
        const pull = event.pull_request;
        if (event.action !== "closed" || pull?.merged !== true) {
            mode = "NO-OP (PR was not merged)";
            candidates = [];
        }
        else if (pull.base?.ref !== defaultBranch || !belongsToRepository(pull.head?.repo, repository)) {
            mode = "NO-OP (not a same-repository PR into the default branch)";
            candidates = [];
        }
        else {
            candidates = candidates.filter(candidate => candidate.name === pull.head.ref);
        }
    }
    else if (eventName !== "schedule") {
        throw new Error(`Unsupported event: ${eventName}`);
    }
    const deleted = [];
    const previewed = [];
    const skipped = [];
    const failures = [];
    for (const candidate of candidates) {
        if (dryRun) {
            previewed.push(candidate);
            continue;
        }
        // Recheck branch tip and protection immediately before the guarded push.
        const currentBranch = await apiGet(`/repos/${repository}/branches/${encodeURIComponent(candidate.name)}`, { allowNotFound: true });
        if (!currentBranch) {
            skipped.push({ name: candidate.name, reason: "branch no longer exists" });
            continue;
        }
        if (currentBranch.commit?.sha !== candidate.sha) {
            skipped.push({ name: candidate.name, reason: "branch tip changed after planning" });
            continue;
        }
        if (currentBranch.protected === true) {
            skipped.push({ name: candidate.name, reason: "branch became protected after planning" });
            continue;
        }
        // Refresh active PR dependencies immediately before attempting deletion.
        const openPulls = await listAllPages(`/repos/${repository}/pulls?state=open`);
        if (hasOpenDependency(openPulls, candidate.name, repository)) {
            skipped.push({ name: candidate.name, reason: "a new open PR now references this branch" });
            continue;
        }
        try {
            const result = executeGuardedDelete(candidate);
            if (result.status === 0) {
                deleted.push(candidate);
                continue;
            }
            const output = `${result.stdout}\n${result.stderr}`.trim();
            if (isExpectedDeletionRejection(output)) {
                skipped.push({ name: candidate.name, reason: `Git rejected guarded deletion: ${output.slice(0, 300)}` });
            }
            else {
                failures.push({ name: candidate.name, reason: output || `git push exited with status ${result.status}` });
            }
        }
        catch (error) {
            failures.push({ name: candidate.name, reason: error instanceof Error ? error.message : String(error) });
        }
    }
    writeSummary({ repository, defaultBranch, mode, plan, selected: candidates, previewed, deleted, skipped, failures });
    if (failures.length > 0)
        process.exitCode = 1;
}
const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
if (invokedPath && pathToFileURL(invokedPath).href === import.meta.url) {
    run().catch(error => {
        console.error(error instanceof Error ? error.stack : error);
        process.exitCode = 1;
    });
}

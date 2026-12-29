import fs from "node:fs";
import { pathToFileURL } from "node:url";
const API_VERSION = "2022-11-28";
const REQUIRED_DECLARATION_AFTER = "2026-12-12T00:00:00Z";
const START = "<!-- write-set:start -->";
const END = "<!-- write-set:end -->";
export function normalizeRepoPath(value) {
    if (typeof value !== "string" || !value.trim())
        throw new TypeError("write-set paths must be non-empty strings");
    const path = value.normalize("NFC").replaceAll("\\", "/");
    if (path.startsWith("/") || /^[A-Za-z]:/.test(path))
        throw new TypeError("absolute write-set paths are forbidden: " + value);
    const parts = path.split("/");
    if (parts.some(part => !part || part === "." || part === ".."))
        throw new TypeError("non-normalized write-set path: " + value);
    return parts.join("/").toLocaleLowerCase("en-US");
}
export function parseWriteSetDeclaration(body) {
    if (typeof body !== "string")
        return { valid: false, error: "PR body is missing" };
    const start = body.indexOf(START);
    const end = body.indexOf(END);
    if (start < 0 || end < start)
        return { valid: false, error: "missing write-set declaration block" };
    const raw = body.slice(start + START.length, end).trim();
    let value;
    try {
        value = JSON.parse(raw);
    }
    catch {
        return { valid: false, error: "write-set declaration is not valid JSON" };
    }
    if (!value || typeof value !== "object" || Array.isArray(value))
        return { valid: false, error: "write-set declaration must be an object" };
    if (!Array.isArray(value.paths) || !Array.isArray(value.resources) || !Array.isArray(value.depends_on ?? [])) {
        return { valid: false, error: "write-set declaration requires paths, resources, and depends_on arrays" };
    }
    try {
        const paths = [...new Set(value.paths.map(normalizeRepoPath))];
        const resources = [...new Set(value.resources.map(item => {
                if (typeof item !== "string" || !item.trim())
                    throw new TypeError("resource keys must be non-empty strings");
                return item.normalize("NFC").trim().toLocaleLowerCase("en-US");
            }))];
        const dependsOn = [...new Set((value.depends_on ?? []).map(Number))];
        if (dependsOn.some(n => !Number.isSafeInteger(n) || n <= 0))
            throw new TypeError("depends_on entries must be positive PR numbers");
        return { valid: true, paths, resources, dependsOn };
    }
    catch (error) {
        return { valid: false, error: error.message };
    }
}
export function changedPathSet(files = []) {
    const paths = new Set();
    for (const file of files) {
        for (const name of [file.filename, file.previous_filename].filter(Boolean))
            paths.add(normalizeRepoPath(name));
    }
    return paths;
}
export function analyzeWriteSetConflicts(candidate, peers = [], targetFiles = []) {
    const errors = [];
    const warnings = [];
    const conflicts = [];
    const declaration = parseWriteSetDeclaration(candidate.body);
    if (!declaration.valid)
        errors.push("candidate-write-set-invalid: " + declaration.error);
    const actual = changedPathSet(candidate.files);
    if (declaration.valid) {
        const undeclared = [...actual].filter(path => !declaration.paths.includes(path));
        if (undeclared.length)
            errors.push("candidate-write-set-incomplete: " + undeclared.join(", "));
    }
    if (candidate.mergeable === false)
        errors.push("candidate-not-mergeable: GitHub reports a merge conflict");
    if (candidate.mergeable === null || candidate.mergeable === undefined)
        errors.push("candidate-mergeability-unknown: fail closed until GitHub computes mergeability");
    const target = changedPathSet(targetFiles);
    for (const path of actual)
        if (target.has(path))
            conflicts.push({ kind: "target-path", path, with: "target branch" });
    for (const peer of peers) {
        if (peer.number === candidate.number || peer.baseRef !== candidate.baseRef)
            continue;
        const peerPaths = changedPathSet(peer.files);
        for (const path of actual)
            if (peerPaths.has(path)) {
                conflicts.push({ kind: "path", path, with: "PR #" + peer.number });
            }
        const peerDeclaration = parseWriteSetDeclaration(peer.body);
        if (!peerDeclaration.valid) {
            if (Date.parse(peer.createdAt || 0) >= Date.parse(REQUIRED_DECLARATION_AFTER)) {
                errors.push("peer-write-set-missing: PR #" + peer.number);
            }
            else {
                warnings.push("legacy-peer-write-set-missing: PR #" + peer.number + " (path overlap still checked; semantic-resource coverage incomplete)");
            }
            continue;
        }
        const peerUndeclared = [...peerPaths].filter(path => !peerDeclaration.paths.includes(path));
        if (peerUndeclared.length)
            errors.push("peer-write-set-incomplete: PR #" + peer.number + ": " + peerUndeclared.join(", "));
        if (declaration.valid) {
            const shared = declaration.resources.filter(resource => peerDeclaration.resources.includes(resource));
            for (const resource of shared)
                conflicts.push({ kind: "resource", resource, with: "PR #" + peer.number });
        }
    }
    const uniqueConflicts = [...new Map(conflicts.map(item => [JSON.stringify(item), item])).values()];
    return { ok: errors.length === 0 && uniqueConflicts.length === 0, errors, warnings, conflicts: uniqueConflicts };
}
async function apiGet(url, token) {
    const response = await fetch(url, {
        headers: {
            Accept: "application/vnd.github+json",
            Authorization: "Bearer " + token,
            "X-GitHub-Api-Version": API_VERSION
        }
    });
    if (!response.ok)
        throw new Error("GitHub API " + response.status + " for " + url + ": " + (await response.text()).slice(0, 500));
    return response;
}
async function fetchPages(url, token) {
    const values = [];
    let next = url;
    while (next) {
        const response = await apiGet(next, token);
        const page = await response.json();
        if (!Array.isArray(page))
            throw new Error("Expected a paginated array from " + next);
        values.push(...page);
        const link = response.headers.get("link") || "";
        const match = link.split(",").map(part => part.match(/<([^>]+)>;\s*rel="next"/)).find(Boolean);
        next = match?.[1] || null;
    }
    return values;
}
export async function collectTargetBranchChanges(repo, baseRef, headSha, getJson) {
    const branchUrl = "https://api.github.com/repos/" + repo + "/branches/" + encodeURIComponent(baseRef);
    const branch = await getJson(branchUrl);
    const targetSha = branch.commit?.sha;
    if (!targetSha)
        throw new Error("Could not resolve current target branch SHA; fail closed");
    const compare = await getJson("https://api.github.com/repos/" + repo + "/compare/" + targetSha + "..." + headSha);
    if (!compare.merge_base_commit?.sha || compare.too_large)
        throw new Error("Cannot establish a complete merge base/target diff; fail closed");
    if (compare.merge_base_commit.sha === targetSha)
        return [];
    const targetCompare = await getJson("https://api.github.com/repos/" + repo + "/compare/" + compare.merge_base_commit.sha + "..." + targetSha);
    if (targetCompare.too_large)
        throw new Error("Target-side diff is too large to validate; fail closed");
    return targetCompare.files || [];
}
async function targetChangedFiles(repo, baseRef, headSha, token) {
    return collectTargetBranchChanges(repo, baseRef, headSha, url => apiGet(url, token).then(response => response.json()));
}
async function main() {
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
    const repo = process.env.GITHUB_REPOSITORY;
    const eventPath = process.env.GITHUB_EVENT_PATH;
    if (!token || !repo || !eventPath)
        throw new Error("GITHUB_TOKEN, GITHUB_REPOSITORY, and GITHUB_EVENT_PATH are required");
    const event = JSON.parse(fs.readFileSync(eventPath, "utf8"));
    const eventPR = event.pull_request;
    if (!eventPR?.number)
        throw new Error("This check must run for a pull_request event");
    const root = "https://api.github.com/repos/" + repo;
    const prs = await fetchPages(root + "/pulls?state=open&per_page=100", token);
    const candidateRaw = prs.find(pr => pr.number === eventPR.number);
    if (!candidateRaw)
        throw new Error("Candidate PR is no longer open");
    const candidateFiles = await fetchPages(root + "/pulls/" + candidateRaw.number + "/files?per_page=100", token);
    const targetFiles = await targetChangedFiles(repo, candidateRaw.base.ref, candidateRaw.head.sha, token);
    const peerPRs = prs.filter(pr => pr.number !== candidateRaw.number && pr.base.ref === candidateRaw.base.ref);
    const peers = await Promise.all(peerPRs.map(async (pr) => ({
        number: pr.number,
        baseRef: pr.base.ref,
        createdAt: pr.created_at,
        body: pr.body || "",
        files: await fetchPages(root + "/pulls/" + pr.number + "/files?per_page=100", token)
    })));
    const result = analyzeWriteSetConflicts({
        number: candidateRaw.number,
        baseRef: candidateRaw.base.ref,
        createdAt: candidateRaw.created_at,
        body: candidateRaw.body || "",
        files: candidateFiles,
        mergeable: candidateRaw.mergeable
    }, peers, targetFiles);
    console.log(JSON.stringify({
        candidate: candidateRaw.number,
        base: candidateRaw.base.ref,
        head: candidateRaw.head.sha,
        targetChangedFiles: targetFiles.length,
        peersChecked: peers.length,
        ...result
    }, null, 2));
    if (!result.ok)
        process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch(error => {
        console.error(error.stack || error.message || String(error));
        process.exitCode = 2;
    });
}

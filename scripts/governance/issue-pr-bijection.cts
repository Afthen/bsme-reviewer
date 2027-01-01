"use strict";

const OWNER = "Afthen";
const REPO = "bsme-reviewer";
const API = "https://api.github.com";

// Grace window for a newly opened issue before it must have an owning PR.
// Today's pattern is "open the issue, then open its PR in the same turn", so
// the check would otherwise fail during that gap. 15 minutes covers a normal
// turn (including slow CI/event delivery) while an older orphan still fails.
const ISSUE_PR_GRACE_WINDOW_MS = 15 * 60 * 1000;
const GRACE_WINDOW_MS = ISSUE_PR_GRACE_WINDOW_MS;

// Labels that mark an open issue as intentionally parked in the queue with no
// owning PR yet. The agent adds one of these labels when parking an issue and
// removes it when the issue is claimed (a PR opens that closes it).
const PARKED_ISSUE_LABELS = new Set(["parked", "queue"]);

function issueLabels(issue) {
  const raw = issue && (issue.labels || issue.label || issue.tags || []);
  const list = Array.isArray(raw) ? raw : [raw];
  return list
    .map(item => (typeof item === "string" ? item : (item && (item.name || item.label || item.value))))
    .filter(item => item != null)
    .map(item => String(item));
}

function isParkedIssue(issue) {
  return issueLabels(issue).some(name => PARKED_ISSUE_LABELS.has(String(name).trim().toLowerCase()));
}

function closingReferences(body) {
  const matches = [...String(body || "").matchAll(/\b(close[sd]?|fix(?:es|ed)?|resolve[sd]?)\s+#(\d+)\b/gi)];
  return matches.map(match => ({ keyword: match[1].toLowerCase(), issueNumber: Number(match[2]) }));
}

function issueCreatedAtMs(issue) {
  const raw = issue && (issue.created_at || issue.createdAt || issue.created);
  if (!raw) return null;
  const parsed = Date.parse(String(raw));
  return Number.isNaN(parsed) ? null : parsed;
}

function validateIssuePrBijection(input) {
  const issues = (input && input.issues) || [];
  const pullRequests = (input && input.pullRequests) || [];
  const now = (input && (input.now ?? input.nowMs ?? input.currentTime ?? input.asOf)) != null
    ? Number(input.now ?? input.nowMs ?? input.currentTime ?? input.asOf)
    : Date.now();
  const graceWindowMs = (input && (input.graceWindowMs ?? input.graceMs ?? input.gracePeriodMs ?? input.graceWindow)) != null
    ? Number(input.graceWindowMs ?? input.graceMs ?? input.gracePeriodMs ?? input.graceWindow)
    : ISSUE_PR_GRACE_WINDOW_MS;

  const errors = [];
  const openIssueCandidates = (issues || []).filter(item => item.state === "open" && !item.pull_request);
  const externalPrerequisiteIssues = openIssueCandidates.filter(item =>
    /<!--\s*external-prerequisite:\s*owner-action\s*-->/.test(String(item.body || ""))
  );
  const externalPrerequisiteNumbers = new Set(externalPrerequisiteIssues.map(item => item.number));
  const nonExternalCandidates = openIssueCandidates.filter(item => !externalPrerequisiteNumbers.has(item.number));

  const referencedByPr = new Set();
  for (const pr of (pullRequests || []).filter(item => item.state === "open")) {
    for (const reference of closingReferences(pr.body)) {
      referencedByPr.add(reference.issueNumber);
    }
  }

  const parkedIssues = [];
  const gracedIssues = [];
  const openIssues = [];
  for (const issue of nonExternalCandidates) {
    if (isParkedIssue(issue)) {
      parkedIssues.push(issue.number);
      continue;
    }
    if (referencedByPr.has(issue.number)) {
      openIssues.push(issue);
      continue;
    }
    const created = issueCreatedAtMs(issue);
    const age = created == null ? Infinity : now - created;
    if (age < graceWindowMs) {
      gracedIssues.push(issue.number);
      continue;
    }
    openIssues.push(issue);
  }

  const openPrs = (pullRequests || []).filter(item => item.state === "open");
  const issueByNumber = new Map(openIssues.map(item => [item.number, item]));
  const prByIssue = new Map();
  const issueByPr = new Map();

  for (const pr of openPrs) {
    const refs = closingReferences(pr.body);
    if (refs.length !== 1 || refs[0]?.keyword !== "closes") {
      errors.push(`PR #${pr.number} must contain exactly one closing reference (literal Closes); found ${refs.length}`);
    }

    const validRefs = refs.filter(reference => issueByNumber.has(reference.issueNumber));
    for (const reference of refs) {
      if (!issueByNumber.has(reference.issueNumber)) {
        errors.push(`PR #${pr.number} closes #${reference.issueNumber}, which is not an open issue`);
        continue;
      }
      const issueNumber = reference.issueNumber;
      if (prByIssue.has(issueNumber) && prByIssue.get(issueNumber) !== pr.number) {
        errors.push(`issue #${issueNumber} is owned by multiple open PRs: #${prByIssue.get(issueNumber)} and #${pr.number}`);
      } else {
        prByIssue.set(issueNumber, pr.number);
      }
    }
    if (refs.length === 1 && refs[0].keyword === "closes" && validRefs.length === 1) {
      issueByPr.set(pr.number, refs[0].issueNumber);
    }
  }

  for (const issue of openIssues) {
    const owner = prByIssue.get(issue.number);
    if (!owner) errors.push(`open issue #${issue.number} has no unique owning PR`);
    const competing = openPrs.filter(pr => closingReferences(pr.body).some(reference => reference.issueNumber === issue.number));
    if (competing.length > 1) errors.push(`open issue #${issue.number} has ${competing.length} owning PRs`);
  }

  for (const pr of openPrs) {
    if (!issueByPr.has(pr.number)) errors.push(`open PR #${pr.number} has no unique open issue owner`);
  }

  if (openIssues.length !== openPrs.length) {
    errors.push(`open issue/PR counts differ: ${openIssues.length} issues, ${openPrs.length} PRs`);
  }
  return {
    ok: errors.length === 0,
    openIssueCount: openIssueCandidates.length,
    openImplementationIssueCount: openIssues.length,
    externalPrerequisiteIssueCount: externalPrerequisiteIssues.length,
    externalPrerequisiteIssues: externalPrerequisiteIssues.map(item => item.number),
    parkedIssueCount: parkedIssues.length,
    parkedIssues: parkedIssues,
    gracedIssueCount: gracedIssues.length,
    gracedIssues: gracedIssues,
    graceWindowMs: graceWindowMs,
    openPullRequestCount: openPrs.length,
    errors
  };
}

async function githubList(path, token) {
  const result = [];
  for (let page = 1; ; page += 1) {
    const response = await fetch(`${API}/repos/${OWNER}/${REPO}/${path}?state=open&per_page=100&page=${page}`, {
      headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" }
    });
    if (!response.ok) throw new Error(`GitHub API ${response.status} for ${path}: ${await response.text()}`);
    const rows = await response.json();
    result.push(...rows);
    if (rows.length < 100) return result;
  }
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN is required");
  const [issues, pulls] = await Promise.all([githubList("issues", token), githubList("pulls", token)]);
  const report = validateIssuePrBijection({ issues, pullRequests: pulls });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  if (!report.ok) process.exitCode = 1;
}

if (require.main === module) main().catch(error => { process.stderr.write(error.stack + "\n"); process.exitCode = 2; });
module.exports = { closingReferences, validateIssuePrBijection, ISSUE_PR_GRACE_WINDOW_MS, GRACE_WINDOW_MS, PARKED_ISSUE_LABELS, isParkedIssue };

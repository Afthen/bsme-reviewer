"use strict";

const OWNER = "Afthen";
const REPO = "bsme-reviewer";
const API = "https://api.github.com";
const { metadataFromIssue } = require("./validate-agent-task-graph.cjs");

function closingReferences(body) {
  const matches = [...String(body || "").matchAll(/\b(close[sd]?|fix(?:es|ed)?|resolve[sd]?)\s+#(\d+)\b/gi)];
  return matches.map(match => ({ keyword: match[1].toLowerCase(), issueNumber: Number(match[2]) }));
}

function validateIssuePrBijection({ issues, pullRequests }) {
  const errors = [];
  const openIssueCandidates = (issues || []).filter(item => item.state === "open" && !item.pull_request);
  const metadataByIssue = new Map();
  for (const issue of openIssueCandidates) {
    try {
      metadataByIssue.set(issue.number, metadataFromIssue(issue));
    } catch (error) {
      metadataByIssue.set(issue.number, null);
      errors.push("issue #" + issue.number + " has invalid task metadata: " + error.message);
    }
  }
  const structuralParentIssues = openIssueCandidates.filter(issue => {
    const metadata = metadataByIssue.get(issue.number);
    if (metadata === null) return false;
    if (!Array.isArray(metadata.children)) {
      errors.push("issue #" + issue.number + " task metadata children must be an array");
      return false;
    }
    return metadata.children.length > 0;
  });
  const structuralParentNumbers = new Set(structuralParentIssues.map(item => item.number));
  const externalPrerequisiteIssues = openIssueCandidates.filter(item =>
    /<!--\s*external-prerequisite:\s*owner-action\s*-->/.test(String(item.body || ""))
  );
  const externalPrerequisiteNumbers = new Set(externalPrerequisiteIssues.map(item => item.number));
  for (const issue of structuralParentIssues) {
    if (externalPrerequisiteNumbers.has(issue.number)) {
      errors.push("issue #" + issue.number + " cannot be both a structural parent and an external prerequisite");
    }
  }
  const openIssues = openIssueCandidates.filter(item =>
    !externalPrerequisiteNumbers.has(item.number) && !structuralParentNumbers.has(item.number)
  );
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
      if (structuralParentNumbers.has(reference.issueNumber)) {
        errors.push("PR #" + pr.number + " closes structural parent issue #" + reference.issueNumber + "; PRs must close leaf implementation issues");
        continue;
      }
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
    structuralParentIssueCount: structuralParentIssues.length,
    structuralParentIssues: structuralParentIssues.map(item => item.number),
    externalPrerequisiteIssueCount: externalPrerequisiteIssues.length,
    externalPrerequisiteIssues: externalPrerequisiteIssues.map(item => item.number),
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
module.exports = { closingReferences, validateIssuePrBijection };

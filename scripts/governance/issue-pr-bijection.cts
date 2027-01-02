"use strict";

const OWNER = "Afthen";
const REPO = "bsme-reviewer";
const API = "https://api.github.com";

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "in", "into", "is", "it", "of", "on", "or", "that", "the", "to", "with", "this", "these", "those", "we", "i", "you"
]);

function closingReferences(body) {
  const matches = [...String(body || "").matchAll(/\b(close[sd]?|fix(?:es|ed)?|resolve[sd]?)\s+#(\d+)\b/gi)];
  return matches.map(match => ({ keyword: match[1].toLowerCase(), issueNumber: Number(match[2]) }));
}

function labelNames(issue) {
  const labels = (issue && issue.labels) || [];
  return labels.map(label => (typeof label === "string" ? label : (label && label.name) || "")).filter(Boolean);
}

function issueComments(issue, commentsByIssue) {
  const list = [];
  if (Array.isArray(issue && issue.comments)) list.push(...issue.comments);
  if (commentsByIssue) {
    const fromMap = commentsByIssue[issue.number] || commentsByIssue[String(issue.number)];
    if (Array.isArray(fromMap)) list.push(...fromMap);
  }
  return list;
}

function isClaimComment(comment, nowMs) {
  if (!comment) return false;
  const created = comment.created_at || comment.createdAt || comment.date;
  if (!created) return false;
  const createdMs = Date.parse(created);
  if (Number.isNaN(createdMs)) return false;
  if (nowMs - createdMs > 24 * 60 * 60 * 1000) return false;
  if (comment.claim === true) return true;
  const body = String(comment.body || comment.text || "");
  return /\bclaim\b/i.test(body);
}

function significantWords(title) {
  const cleaned = String(title || "").replace(/```[\s\S]*?```/g, " ");
  return cleaned
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(token => token.length > 2 && !STOP_WORDS.has(token) && !/^\d+$/.test(token));
}

function filePaths(body) {
  const text = String(body || "").replace(/```[\s\S]*?```/g, " ");
  const matches = text.match(/(?:^|[\s(])([A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)+\.[A-Za-z0-9]+)\b/g) || [];
  return matches.map(match => match.trim().replace(/^[\s(]+/, ""));
}

function hasDistinct(body, otherNumber) {
  const text = String(body || "");
  return new RegExp(`^\\s*distinct:\\s*#${otherNumber}\\b`, "im").test(text) || new RegExp(`distinct:\\s*#${otherNumber}\\b`, "i").test(text);
}

function validateIssuePrBijection({ issues, pullRequests, branches, comments, commentsByIssue, now }) {
  const errors = [];
  const nowMs = now ? (typeof now === "number" ? now : Date.parse(now)) : Date.now();
  const openIssueCandidates = (issues || []).filter(item => item.state === "open" && !item.pull_request);
  const externalPrerequisiteIssues = openIssueCandidates.filter(item =>
    /<!--\s*external-prerequisite:\s*owner-action\s*-->/.test(String(item.body || ""))
  );
  const externalPrerequisiteNumbers = new Set(externalPrerequisiteIssues.map(item => item.number));
  const openIssues = openIssueCandidates.filter(item => !externalPrerequisiteNumbers.has(item.number));
  const openPrs = (pullRequests || []).filter(item => item.state === "open");
  const issueByNumber = new Map(openIssues.map(item => [item.number, item]));
  const prByIssue = new Map();
  const issueByPr = new Map();

  const commentMap = commentsByIssue || {};
  if (Array.isArray(comments)) {
    for (const comment of comments) {
      const num = comment.issue_number || comment.issueNumber || comment.number;
      if (num == null) continue;
      if (!commentMap[num]) commentMap[num] = [];
      commentMap[num].push(comment);
    }
  }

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
    const labels = labelNames(issue);
    const isParked = labels.includes("parked");
    const isOwnerAction = externalPrerequisiteNumbers.has(issue.number);
    const claimComments = issueComments(issue, commentMap).filter(c => isClaimComment(c, nowMs));
    const hasClaim = claimComments.length > 0;
    const createdAt = issue.created_at || issue.createdAt;
    const createdMs = createdAt ? Date.parse(createdAt) : NaN;
    const isFresh = !Number.isNaN(createdMs) && nowMs - createdMs <= 15 * 60 * 1000;

    const accounted = Boolean(owner) || isParked || isOwnerAction || hasClaim || isFresh;
    if (!accounted) {
      errors.push(`open issue #${issue.number} has no unique owning PR`);
    }
    const competing = openPrs.filter(pr => closingReferences(pr.body).some(reference => reference.issueNumber === issue.number));
    if (competing.length > 1) errors.push(`open issue #${issue.number} has ${competing.length} owning PRs`);
  }

  for (const pr of openPrs) {
    if (!issueByPr.has(pr.number)) errors.push(`open PR #${pr.number} has no unique open issue owner`);
  }

  // Branch accounting
  const openPrHeads = new Set(openPrs.map(pr => pr.head && (pr.head.ref || pr.head.label) || pr.headRef).filter(Boolean));
  const branchList = (branches || []).map(b => (typeof b === "string" ? b : (b && (b.name || b.ref)))).filter(Boolean);
  for (const branch of branchList) {
    if (branch === "main" || branch === "master") continue;
    if (openPrHeads.has(branch)) continue;
    if (String(branch).startsWith("keep/")) continue;
    errors.push(`orphaned branch ${branch} has no open PR`);
  }

  // Duplicate issues
  for (let i = 0; i < openIssues.length; i += 1) {
    for (let j = i + 1; j < openIssues.length; j += 1) {
      const a = openIssues[i];
      const b = openIssues[j];
      const wordsA = new Set(significantWords(a.title));
      const wordsB = significantWords(b.title);
      const shared = wordsB.filter(w => wordsA.has(w));
      const pathsA = new Set(filePaths(a.body));
      const pathsB = filePaths(b.body);
      const sharedPaths = pathsB.filter(p => pathsA.has(p));
      const duplicate = shared.length >= 2 || sharedPaths.length >= 1;
      if (!duplicate) continue;
      const distinct = hasDistinct(a.body, b.number) || hasDistinct(b.body, a.number);
      if (distinct) continue;
      errors.push(`duplicate issue: #${a.number} and #${b.number} share significant title words or file paths`);
    }
  }

  return {
    ok: errors.length === 0,
    openIssueCount: openIssueCandidates.length,
    openImplementationIssueCount: openIssues.length,
    externalPrerequisiteIssueCount: externalPrerequisiteIssues.length,
    externalPrerequisiteIssues: externalPrerequisiteIssues.map(item => numberOr(item.number)),
    openPullRequestCount: openPrs.length,
    errors
  };
}

function numberOr(n) { return n; }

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

async function githubBranches(token) {
  const result = [];
  for (let page = 1; ; page += 1) {
    const response = await fetch(`${API}/repos/${OWNER}/${REPO}/branches?per_page=100&page=${page}`, {
      headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" }
    });
    if (!response.ok) throw new Error(`GitHub API ${response.status} for branches: ${await response.text()}`);
    const rows = await response.json();
    result.push(...rows);
    if (rows.length < 100) return result;
  }
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN is required");
  const [issues, pulls, branches] = await Promise.all([githubList("issues", token), githubList("pulls", token), githubBranches(token)]);
  // fetch comments for issues
  const commentsByIssue = {};
  for (const issue of issues.filter(i => !i.pull_request)) {
    const response = await fetch(`${API}/repos/${OWNER}/${REPO}/issues/${issue.number}/comments?per_page=100`, {
      headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" }
    });
    if (response.ok) commentsByIssue[issue.number] = await response.json();
  }
  const report = validateIssuePrBijection({ issues, pullRequests: pulls, branches, commentsByIssue });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  if (!report.ok) process.exitCode = 1;
}

if (require.main === module) main().catch(error => { process.stderr.write(error.stack + "\n"); process.exitCode = 2; });
module.exports = { closingReferences, validateIssuePrBijection, significantWords, filePaths };
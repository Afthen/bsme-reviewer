import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { closingReferences, validateIssuePrBijection } = require("@scripts/governance/issue-pr-bijection.cjs");

test("accepts a strict one-to-one open issue and PR mapping", () => {
  const report = validateIssuePrBijection({
    issues: [{ number: 10, state: "open" }, { number: 11, state: "open" }, { number: 90, state: "open", pull_request: {} }],
    pullRequests: [
      { number: 20, state: "open", body: "Implements the outcome. Closes #10" },
      { number: 21, state: "open", body: "Implements the other outcome. Closes #11" }
    ]
  });
  assert.equal(report.ok, true);
  assert.equal(report.openIssueCount, 2);
  assert.equal(report.openPullRequestCount, 2);
});

test("rejects orphan issues, orphan PRs, duplicate ownership, and multiple closing references", () => {
  const report = validateIssuePrBijection({
    issues: [{ number: 10, state: "open" }, { number: 11, state: "open" }, { number: 12, state: "open" }, { number: 13, state: "open" }],
    pullRequests: [
      { number: 20, state: "open", body: "Closes #10 and closes #11" },
      { number: 21, state: "open", body: "Closes #10" },
      { number: 22, state: "open", body: "No issue reference" }
    ]
  });
  assert.equal(report.ok, false);
  assert.ok(report.errors.some(error => error.includes("exactly one closing reference")));
  assert.ok(report.errors.some(error => error.includes("multiple open PRs")));
  assert.ok(report.errors.some(error => error.includes("no unique owning PR")));
  assert.ok(report.errors.some(error => error.includes("counts differ")));
});

test("closing references are case-insensitive and distinguish GitHub closing keywords", () => {
  assert.deepEqual(closingReferences("CLOSES #3; fixes #4; resolves #5"), [
    { keyword: "closes", issueNumber: 3 },
    { keyword: "fixes", issueNumber: 4 },
    { keyword: "resolves", issueNumber: 5 }
  ]);
});

test("requires the literal Closes keyword rather than Fixes or Resolves", () => {
  const report = validateIssuePrBijection({
    issues: [{ number: 10, state: "open" }],
    pullRequests: [{ number: 20, state: "open", body: "Fixes #10" }]
  });
  assert.equal(report.ok, false);
  assert.ok(report.errors.some(error => error.includes("exactly one closing reference")));
});


test("pull request template asks for the literal Closes reference required by E-21", () => {
  const template = fs.readFileSync(new URL("../.github/PULL_REQUEST_TEMPLATE.md", import.meta.url), "utf8");
  assert.match(template, /^Closes #/m);
});

test("issue-PR ownership does not rerun for code-only PR synchronize events", () => {
  const workflow = fs.readFileSync(new URL("../.github/workflows/issue-pr-bijection.yml", import.meta.url), "utf8");
  assert.match(workflow, /types: \[opened, edited, closed, reopened\]/);
  assert.doesNotMatch(workflow, /types: \[[^\]]*synchronize/);
});


test("classifies explicitly marked owner-managed external prerequisites outside the implementation bijection", () => {
  const report = validateIssuePrBijection({
    issues: [
      { number: 10, state: "open" },
      { number: 11, state: "open", body: "Owner-managed automation-token configuration. <!-- external-prerequisite: owner-action -->" }
    ],
    pullRequests: [{ number: 20, state: "open", body: "Implements the outcome. Closes #10" }]
  });
  assert.equal(report.ok, true);
  assert.equal(report.openIssueCount, 2);
  assert.equal(report.openImplementationIssueCount, 1);
  assert.equal(report.externalPrerequisiteIssueCount, 1);
  assert.deepEqual(report.externalPrerequisiteIssues, [11]);
  assert.equal(report.openPullRequestCount, 1);
});

test("does not exempt unmarked owner-action issues from the implementation bijection", () => {
  const report = validateIssuePrBijection({
    issues: [
      { number: 10, state: "open" },
      { number: 11, state: "open", body: "Owner-managed configuration, but no exact prerequisite marker." }
    ],
    pullRequests: [{ number: 20, state: "open", body: "Implements the outcome. Closes #10" }]
  });
  assert.equal(report.ok, false);
  assert.equal(report.openIssueCount, 2);
  assert.equal(report.openImplementationIssueCount, 2);
  assert.equal(report.externalPrerequisiteIssueCount, 0);
  assert.ok(report.errors.some(error => error.includes("open issue #11 has no unique owning PR")));
  assert.ok(report.errors.some(error => error.includes("2 issues, 1 PRs")));
});

test("an implementation PR cannot close an external prerequisite issue", () => {
  const report = validateIssuePrBijection({
    issues: [{ number: 11, state: "open", body: "<!-- external-prerequisite: owner-action -->" }],
    pullRequests: [{ number: 20, state: "open", body: "Closes #11" }]
  });
  assert.equal(report.ok, false);
  assert.ok(report.errors.some(error => error.includes("not an open issue")));
});

test("classifies a parked (labeled) issue outside the implementation bijection", () => {
  const report = validateIssuePrBijection({
    issues: [
      { number: 10, state: "open" },
      { number: 11, state: "open", labels: [{ name: "parked" }] }
    ],
    pullRequests: [{ number: 20, state: "open", body: "Implements the outcome. Closes #10" }]
  });
  assert.equal(report.ok, true);
  assert.equal(report.openIssueCount, 2);
  assert.equal(report.openImplementationIssueCount, 1);
  assert.equal(report.parkedIssueCount, 1);
  assert.deepEqual(report.parkedIssues, [11]);
  assert.equal(report.openPullRequestCount, 1);
});

test("classifies a queue-labeled issue outside the implementation bijection", () => {
  const report = validateIssuePrBijection({
    issues: [
      { number: 10, state: "open" },
      { number: 11, state: "open", labels: ["queue"] }
    ],
    pullRequests: [{ number: 20, state: "open", body: "Implements the outcome. Closes #10" }]
  });
  assert.equal(report.ok, true);
  assert.equal(report.parkedIssueCount, 1);
  assert.deepEqual(report.parkedIssues, [11]);
});

test("does not exempt an unlabeled waiting issue from the implementation bijection", () => {
  const report = validateIssuePrBijection({
    issues: [
      { number: 10, state: "open" },
      { number: 11, state: "open", body: "Waiting for a PR, but no parked label." }
    ],
    pullRequests: [{ number: 20, state: "open", body: "Implements the outcome. Closes #10" }]
  });
  assert.equal(report.ok, false);
  assert.equal(report.parkedIssueCount, 0);
  assert.ok(report.errors.some(error => error.includes("open issue #11 has no unique owning PR")));
});

test("an implementation PR cannot close a parked issue", () => {
  const report = validateIssuePrBijection({
    issues: [{ number: 11, state: "open", labels: [{ name: "parked" }] }],
    pullRequests: [{ number: 20, state: "open", body: "Closes #11" }]
  });
  assert.equal(report.ok, false);
  assert.ok(report.errors.some(error => error.includes("not an open issue")));
});

test("a freshly created issue without a PR is inside the grace window", () => {
  const now = Date.parse("2026-01-01T00:00:00.000Z");
  const report = validateIssuePrBijection({
    now,
    issues: [{ number: 10, state: "open", created_at: new Date(now - 60 * 1000).toISOString() }],
    pullRequests: []
  });
  assert.equal(report.ok, true);
  assert.equal(report.gracedIssueCount, 1);
});

test("an issue older than the grace window without a PR still fails", () => {
  const now = Date.parse("2026-01-01T00:00:00.000Z");
  const report = validateIssuePrBijection({
    now,
    issues: [{ number: 10, state: "open", created_at: new Date(now - 20 * 60 * 1000).toISOString() }],
    pullRequests: []
  });
  assert.equal(report.ok, false);
  assert.ok(report.errors.some(error => error.includes("no unique owning PR")));
});

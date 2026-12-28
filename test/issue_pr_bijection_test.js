import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { closingReferences, validateIssuePrBijection } = require("../scripts/issue-pr-bijection.cjs");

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


function taskMetadata(issue, parent, children = []) {
  const metadata = {
    schemaVersion: 1,
    issue,
    parent,
    children,
    dependencies: [],
    writeSet: [],
    sharedResources: [],
    readiness: "active",
    blockers: [],
    checkpoint: {
      state: "test fixture",
      branch: "feature/test",
      base: "abcdef0",
      nextAction: "exercise the issue graph"
    }
  };
  return "<!-- agent-task:v1 -->\n" + String.fromCharCode(96, 96, 96) + "json\n" +
    JSON.stringify(metadata, null, 2) +
    "\n" + String.fromCharCode(96, 96, 96) + "\n<!-- /agent-task:v1 -->"
}

test("allows structural parent issues without PRs while requiring one PR per implementation leaf", () => {
  const report = validateIssuePrBijection({
    issues: [
      { number: 100, state: "open", body: taskMetadata(100, null, [10, 11]) },
      { number: 10, state: "open", body: taskMetadata(10, 100) },
      { number: 11, state: "open", body: taskMetadata(11, 100) }
    ],
    pullRequests: [
      { number: 20, state: "open", body: "Closes #10" },
      { number: 21, state: "open", body: "Closes #11" }
    ]
  });
  assert.equal(report.ok, true);
  assert.equal(report.openIssueCount, 3);
  assert.equal(report.openImplementationIssueCount, 2);
  assert.equal(report.structuralParentIssueCount, 1);
  assert.deepEqual(report.structuralParentIssues, [100]);
  assert.equal(report.openPullRequestCount, 2);
});

test("rejects a PR that closes a structural parent instead of an implementation leaf", () => {
  const report = validateIssuePrBijection({
    issues: [
      { number: 100, state: "open", body: taskMetadata(100, null, [10]) },
      { number: 10, state: "open", body: taskMetadata(10, 100) }
    ],
    pullRequests: [
      { number: 20, state: "open", body: "Closes #100" },
      { number: 21, state: "open", body: "Closes #10" }
    ]
  });
  assert.equal(report.ok, false);
  assert.ok(report.errors.some(error => error.includes("structural parent issue #100")));
});

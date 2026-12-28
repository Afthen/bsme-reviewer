import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const { EFFECTIVE_PR_NUMBER, parseCommitTrailers, isForeignMergeCommit, isAssistantAuthored, isAssistantAuthoredMarker, validateEventBody, validateAgentEventSnapshot } =
  require("../scripts/agent-event-audit.cjs");

test("event audit activation is bound to the BSME governance adoption PR", () => {
  assert.equal(EFFECTIVE_PR_NUMBER, 740);
});
test("commit trailer parser recognizes event identity without an agent identity field", () => {
  const parsed = parseCommitTrailers("feat: task result\n\nTask-Id: issue-12\nExecution-Id: exec-12\nEvent-Id: evt-12\nRun-Id: 12345");
  assert.equal(parsed.hasAny, true);
  assert.equal(parsed.values["Task-Id"], "issue-12");
  assert.equal(parsed.values["Event-Id"], "evt-12");
  assert.equal(parsed.values["Agent-Id"], undefined);
});
test("event audit fails closed when its source-native activation record is absent", () => {
  const result = validateAgentEventSnapshot({ issues: [], pullRequests: [], comments: [] }, {
    schemaVersion: 1,
    authorization: "owner-directed-history-preserving-remediation",
    cutoffAt: "2026-12-21T00:00:00Z",
    remediations: []
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("activation PR #740")));
});


test("post-migration trailer remediations are exact, timestamp-free source records", () => {
  const manifest = JSON.parse(readFileSync(new URL("../docs/agent-event-remediations.json", import.meta.url), "utf8"));
  const records = manifest.postMigrationRemediations;
  assert.equal(records.length, 7);
  assert.deepEqual(
    records.map(record => [record.pullRequest, record.mergeCommitSha]),
    [
      [757, "ece3d7fec921ec2102aeb6f46ce06dfec62fd29f"],
      [758, "0659bbe45bef7e578a584cc2dfef16d244407a22"],
      [767, "b36a14b93b43beb722d24a65706ec285dec31655"],
      [773, "fd388b79be6e7e7141727da079bf441a024e4918"],
      [774, "4b21eb1619b8b6b49fccd762ef2b503c732170a3"],
      [794, "1caba03c55bd343721513f0c53f4141587112b48"],
      [793, "5a08ee9a745c72daac68756f84413928166451f0"]
    ]
  );
  assert.equal(new Set(records.map(record => record.pullRequest)).size, records.length);
  assert.equal(new Set(records.map(record => record.mergeCommitSha)).size, records.length);
  for (const record of records) {
    assert.equal(record.source, "pull-request-event-record");
    assert.equal(record.eventMetadata.schemaVersion, 3);
    assert.equal(Object.hasOwn(record.eventMetadata, "occurredAt"), false);
    assert.equal(record.eventMetadata.runId, null);
  }
});


test("a PR commit inventory does not re-audit a merge commit owned by another PR", () => {
  const owners = new Map([["parent-merge-sha", 751]]);
  assert.equal(isForeignMergeCommit({ sha: "parent-merge-sha" }, 768, owners), true);
  assert.equal(isForeignMergeCommit({ sha: "parent-merge-sha" }, 751, owners), false);
  assert.equal(isForeignMergeCommit({ sha: "independent-commit" }, 768, owners), false);
  assert.equal(isForeignMergeCommit(null, 768, owners), false);
});


test("typed top-level assistant authorship markers use a strict first-line grammar", () => {
  const markers = [
    "<!-- authored-by:assistant -->",
    "<!-- authored-by:assistant | task-record -->",
    "<!-- authored-by:assistant | pr-description -->",
    "<!-- authored-by:assistant | canonical-status -->",
    "<!-- authored-by:assistant | correspondence -->",
    "<!-- authored-by:assistant | canonical-reply -->",
    "<!-- authored-by:assistant | custom-2 -->"
  ];
  for (const marker of markers) {
    assert.equal(isAssistantAuthoredMarker(marker + "\nrecord"), true, marker);
    assert.equal(isAssistantAuthored({ user: { login: "Afthen" }, body: marker + "\nrecord" }), true, marker);
    assert.equal(isAssistantAuthoredMarker("context\n" + marker), false, marker);
  }
  for (const invalid of [
    "<!-- authored-by:assistant | -->",
    "<!-- authored-by:assistant | Uppercase -->",
    "<!-- authored-by:assistant | task_record -->",
    "<!-- authored-by:user -->"
  ]) assert.equal(isAssistantAuthoredMarker(invalid + "\nrecord"), false, invalid);
  assert.equal(isAssistantAuthoredMarker("<!-- authored-by:assistant | task-record -->\r\nrecord"), true);
});

test("typed assistant markers without event metadata are rejected by the event audit", () => {
  const errors = [];
  const metadata = validateEventBody({
    body: "<!-- authored-by:assistant | task-record -->\nrecord",
    createdAt: "2026-12-28T00:00:00Z"
  }, "issue #977", "2026-12-21T00:00:00Z", new Map(), errors, true, "createdAt", "issue", 977);
  assert.equal(metadata, null);
  assert.ok(errors.some(error => error.includes("no agent-event:v1 block or agent-event:v2 block")));
});

test("valid v1 event metadata satisfies the typed authorship audit", () => {
  const event = {
    schemaVersion: 3,
    taskId: "issue-977",
    executionId: "exec-977-test",
    eventId: "evt-977-test",
    runId: null
  };
  const fence = String.fromCharCode(96).repeat(3);
  const body = [
    "<!-- authored-by:assistant | task-record -->",
    "<!-- agent-event:v1 -->",
    fence + "json",
    JSON.stringify(event, null, 2),
    fence,
    "<!-- /agent-event:v1 -->"
  ].join("\n");
  const errors = [];
  const metadata = validateEventBody({
    body,
    createdAt: "2026-12-28T00:00:00Z"
  }, "issue #977", "2026-12-21T00:00:00Z", new Map(), errors, true, "createdAt", "issue", 977);
  assert.equal(metadata?.taskId, "issue-977");
  assert.deepEqual(errors, []);
});

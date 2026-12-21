import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { EFFECTIVE_PR_NUMBER, parseCommitTrailers, validateAgentEventSnapshot } =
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

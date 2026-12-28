import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createStudyPlan,
  materializeStudyQueue,
  createStudySessionState,
  markStudyActivityPresented,
  completeStudyActivity,
  finishStudySession,
  restoreStudySession
} from "../src/core/study_session.js";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const { isAssistantAuthoredMarker } = require("./agent-event-audit.cjs");
const leanDirectory = path.join(repositoryRoot, "formal", "lean");
const lean = spawnSync("lake", ["exe", "studySessionVectors"], {
  cwd: leanDirectory,
  encoding: "utf8",
  timeout: 30_000
});
if (lean.error) throw lean.error;
assert.equal(lean.status, 0, lean.stderr || "Lean reference-vector executable failed.");

const expected = new Map();
for (const line of lean.stdout.split(/\r?\n/).filter(Boolean)) {
  const [name, status, cursor, presented, outcomes, endReason, timedOutCurrent] = line.split("\t");
  if (!name || !status || cursor === undefined || presented === undefined ||
      outcomes === undefined || !endReason || timedOutCurrent === undefined) continue;
  expected.set(name, [
    status,
    cursor,
    presented,
    outcomes,
    endReason,
    timedOutCurrent
  ].join("\t"));
}
assert.ok(expected.size >= 10, "Lean did not emit the expected reference vectors.");

const plan = createStudyPlan({
  sessionId: "formal-study-session",
  topicIds: ["topic-a"],
  recipe: [
    { type: "problem", topicId: "topic-a" },
    { type: "problem", topicId: "topic-a" }
  ],
  questionQuota: 2,
  testTimeLimitSeconds: 10,
  launchMode: "test"
});
const queue = materializeStudyQueue(plan);
assert.equal(queue.length, 2, "The conformance fixture must contain exactly two activities.");
const initial = createStudySessionState(plan, queue, 1_000);
const first = queue[0];
const second = queue[1];
const firstResult = {
  activityId: first.activityId,
  type: first.type,
  status: "completed"
};

const presented = markStudyActivityPresented(initial, first.activityId, 2_000).state;
const presentedAgain = markStudyActivityPresented(presented, first.activityId, 2_100).state;
const completedOne = completeStudyActivity(presented, firstResult, 3_000).state;
const duplicateCompletedOne = completeStudyActivity(completedOne, firstResult, 3_100).state;
const presentedSecond = markStudyActivityPresented(completedOne, second.activityId, 4_000).state;
const completedAll = completeStudyActivity(presentedSecond, {
  activityId: second.activityId,
  type: second.type,
  status: "completed"
}, 5_000).state;
const timeoutBeforeDeadline = finishStudySession(initial, 10_000, "test-timeout").state;
const timeoutPresented = finishStudySession(presented, 11_000, "test-timeout").state;
const restoredActive = restoreStudySession(initial).state;
const restoredPresented = restoreStudySession(presented).state;
const earlyEndedAfterOne = finishStudySession(completedOne, 12_000, "finished-early").state;
const restoredEnded = restoreStudySession(completedAll).state;

function project(state) {
  const current = state.queue[state.cursor] ?? null;
  const outcomeIndexes = state.outcomes.map(outcome =>
    queue.findIndex(item => item.activityId === outcome.activityId)
  );
  const endReason = state.endReason === null ? "none" : state.endReason;
  const timedOutCurrent = Boolean(
    state.timedOutActivityId && current &&
    state.timedOutActivityId === current.activityId
  );
  return [
    state.status,
    String(state.cursor),
    String(Boolean(state.presentedActivityId)),
    outcomeIndexes.length ? outcomeIndexes.join(",") : "-",
    endReason,
    String(timedOutCurrent)
  ].join("\t");
}

const actual = new Map([
  ["initial", initial],
  ["presented", presented],
  ["presented-again", presentedAgain],
  ["completed-one", completedOne],
  ["duplicate-completion", duplicateCompletedOne],
  ["completed-all", completedAll],
  ["timeout-before-deadline", timeoutBeforeDeadline],
  ["timeout-presented", timeoutPresented],
  ["restore-active", restoredActive],
  ["restore-presented", restoredPresented],
  ["finish-early-partial", earlyEndedAfterOne],
  ["restore-ended", restoredEnded]
].map(([name, state]) => [name, project(state)]));

for (const [name, expectedProjection] of expected) {
  assert.equal(actual.get(name), expectedProjection, `TypeScript/Lean conformance mismatch for ${name}`);
}
for (const name of actual.keys()) {
  assert.ok(expected.has(name), `Lean reference model is missing TypeScript case ${name}`);
}
process.stdout.write(`Lean reference model matched TypeScript Study-session functions for ${actual.size} finite conformance vectors.\n`);

const markerBodies = [
  "<!-- authored-by:assistant -->\nrecord",
  "<!-- authored-by:assistant | task-record -->\nrecord",
  "<!-- authored-by:assistant | pr-description -->\nrecord",
  "<!-- authored-by:assistant | canonical-status -->\nrecord",
  "<!-- authored-by:assistant | correspondence -->\nrecord",
  "<!-- authored-by:assistant | canonical-reply -->\nrecord",
  "<!-- authored-by:assistant | custom-2 -->\nrecord",
  "<!-- authored-by:assistant | -->\nrecord",
  "<!-- authored-by:assistant | Uppercase -->\nrecord",
  "<!-- authored-by:assistant | task_record -->\nrecord",
  "<!-- authored-by:user -->\nrecord",
  "context\n<!-- authored-by:assistant | task-record -->\nrecord",
  "<!-- authored-by:assistant | task-record -->\r\nrecord",
  ""
];
const markerLean = spawnSync("lake", ["exe", "agentEventAuditVectors"], {
  cwd: leanDirectory,
  encoding: "utf8",
  timeout: 30_000
});
if (markerLean.error) throw markerLean.error;
assert.equal(markerLean.status, 0, markerLean.stderr || "Lean agent-event marker reference executable failed.");
const markerLine = markerLean.stdout.split(/\r?\n/).find(line =>
  line.startsWith("AGENT_EVENT_AUDIT_CONFORMANCE_JSON=")
);
assert.ok(markerLine, "Lean did not emit agent-event marker conformance vectors.");
const markerExpected = JSON.parse(markerLine.slice("AGENT_EVENT_AUDIT_CONFORMANCE_JSON=".length));
const markerActual = markerBodies.map(isAssistantAuthoredMarker);
assert.deepEqual(markerActual, markerExpected, "Production JavaScript/Lean agent-event marker mismatch.");
process.stdout.write("Lean reference model matched the production agent-event marker classifier for " + markerActual.length + " finite conformance vectors.\n");

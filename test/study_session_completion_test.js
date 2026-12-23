import test from "node:test";
import assert from "node:assert/strict";
import { createStudyPlan, createStudySessionState, materializeStudyQueue } from "../src/core/study_session.js";
import { completeStudyActivityLifecycle, finishStudySessionEarly } from "../src/core/study_session_completion.js";

function createHarness(type = "problem") {
  const plan = createStudyPlan({
    sessionId: "completion-session", topicIds: ["topic-a"],
    mcqBankIds: type === "mcq" ? ["bank-a"] : [],
    recipe: [
      { type, topicId: type === "mcq" ? undefined : "topic-a", bankId: type === "mcq" ? "bank-a" : undefined },
      { type, topicId: type === "mcq" ? undefined : "topic-a", bankId: type === "mcq" ? "bank-a" : undefined }
    ],
    eligibleActivityTypes: [type], selectedActivityTypes: [type], seed: "completion-seed"
  });
  const queue = materializeStudyQueue(plan);
  const initial = createStudySessionState(plan, queue);
  const state = { ...initial, presentedActivityId: queue[0].activityId, currentActivityState: { activityId: queue[0].activityId, partial: true } };
  const calls = [];
  let current = state;
  const services = {
    getState: () => current,
    setState: value => { current = value; calls.push(["state", value]); },
    setCurrentActivity: value => calls.push(["current", value]),
    cancelMcq: () => calls.push(["cancel-mcq"]),
    stopTimer: () => calls.push(["stop-timer"]),
    clearProblemSessions: value => calls.push(["clear-problems", value]),
    persist: () => calls.push(["persist"]),
    renderSummary: () => calls.push(["summary"]),
    renderNextActivity: () => calls.push(["next"])
  };
  return { services, calls, getState: () => current, activity: queue[0] };
}

test("activity completion rejects stale IDs without side effects", () => {
  const h = createHarness();
  const result = completeStudyActivityLifecycle("completed", {}, "stale", h.services);
  assert.deepEqual(result, { success: false, reason: "activity_mismatch", state: h.getState() });
  assert.deepEqual(h.calls, []);
});

test("skipping preserves partial activity evidence and advances the same queue", () => {
  const h = createHarness();
  const partial = h.getState().currentActivityState;
  const result = completeStudyActivityLifecycle("skipped", { attempts: 2 }, h.activity.activityId, h.services);
  assert.equal(result.success, true);
  assert.equal(result.state.outcomes[0].partialState, partial);
  assert.equal(result.state.outcomes[0].attempts, 2);
  assert.deepEqual(h.calls.map(call => call[0]), ["state", "current", "persist", "next"]);
});

test("MCQ completion cancels its timer before applying the outcome", () => {
  const h = createHarness("mcq");
  const result = completeStudyActivityLifecycle("completed", { score: 1 }, h.activity.activityId, h.services);
  assert.equal(result.success, true);
  assert.deepEqual(h.calls.map(call => call[0]), ["cancel-mcq", "state", "current", "persist", "next"]);
  assert.equal(result.state.status, "active");
});

test("early finish preserves the current problem snapshot and renders the summary", () => {
  const h = createHarness();
  const snapshot = h.getState().currentActivityState;
  const result = finishStudySessionEarly(h.services);
  assert.equal(result.success, true);
  assert.equal(result.state.status, "ended");
  assert.equal(result.state.currentActivityState, snapshot);
  assert.deepEqual(h.calls.map(call => call[0]), ["stop-timer", "state", "current", "persist", "summary"]);
});

test("early finish cancels a current MCQ and safely handles missing session", () => {
  const h = createHarness("mcq");
  finishStudySessionEarly(h.services);
  assert.deepEqual(h.calls.map(call => call[0]), ["stop-timer", "cancel-mcq", "state", "current", "persist", "summary"]);
  const empty = createHarness();
  empty.services.getState = () => null;
  assert.deepEqual(finishStudySessionEarly(empty.services), { success: false, reason: "session_unavailable" });
});

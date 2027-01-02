import test from "node:test";
import assert from "node:assert/strict";

if (typeof globalThis.localStorage === "undefined") {
  const store: Record<string, string> = {};
  globalThis.localStorage = {
    get length() { return Object.keys(store).length; },
    key: index => Object.keys(store)[index] ?? null,
    getItem: key => store[key] ?? null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: key => { delete store[key]; },
    clear: () => { Object.keys(store).forEach(key => delete store[key]); }
  };
}

import {
  configureMasteryModel,
  configureMasteryPool,
  getMasteryDetails,
  getMasteryWorkClock,
  loadMastery,
  recordAttempt
} from "@mastery/index.js";
import {
  completeStudyActivity,
  createStudyPlan,
  createStudySessionState,
  getCurrentStudyActivity,
  markStudyActivityPresented,
  materializeStudyQueue,
  validateStudySessionState
} from "@core/study/study_session.js";
import {
  getStudySessionEndExplanation,
  getStudySessionSummaryHeading
} from "@core/study/study_session_format.js";
import { completeStudyActivityLifecycle } from "@core/study/study_session_completion.js";

function createSkipHarness(rounds = 4) {
  const plan = createStudyPlan({
    sessionId: "skip-session",
    topicIds: ["topic-a"],
    recipe: "problem-focus",
    rounds,
    seed: "skip-seed"
  });
  const queue = materializeStudyQueue(plan);
  let state = createStudySessionState(plan, queue, 100);
  const calls: unknown[][] = [];
  const services = {
    getState: () => state,
    setState: (value: typeof state) => { state = value; calls.push(["state", value]); },
    setCurrentActivity: (value: null) => calls.push(["current", value]),
    cancelMcq: () => calls.push(["cancel-mcq"]),
    stopTimer: () => calls.push(["stop-timer"]),
    clearProblemSessions: (value: typeof state) => calls.push(["clear-problems", value]),
    persist: () => calls.push(["persist"]),
    renderSummary: () => calls.push(["summary"]),
    renderNextActivity: () => calls.push(["next"]),
    now: () => 500
  };
  return { queue, state: () => state, services, calls };
}

test("skip records a skip event with no credit and moves to a different next item", () => {
  const h = createSkipHarness(4);
  const first = getCurrentStudyActivity(h.state());
  assert.ok(first);
  const presented = markStudyActivityPresented(h.state(), first.activityId, 110);
  assert.equal(presented.success, true);
  h.services.setState(presented.state);

  const before = getMasteryWorkClock();
  const result = completeStudyActivityLifecycle("skipped", {}, first.activityId, h.services);
  assert.equal(result.success, true);
  const state = h.state();
  assert.equal(state.status, "active");
  assert.equal(state.cursor, 1);
  assert.equal(validateStudySessionState(state), true);

  const outcome = state.outcomes[0];
  assert.equal(outcome?.status, "skipped");
  const skipEvent = outcome?.skipEvent as Record<string, unknown>;
  assert.equal(skipEvent.kind, "skip");
  assert.equal(skipEvent.activityId, first.activityId);
  assert.equal(skipEvent.activityType, "problem");
  assert.equal(skipEvent.credit, "none");
  assert.equal(skipEvent.nextActivityId, h.queue[1]?.activityId);
  assert.notEqual(skipEvent.nextActivityId, first.activityId);
  assert.equal("success" in (outcome ?? {}), false);
  assert.equal("correct" in (outcome ?? {}), false);
  assert.equal("streak" in (outcome ?? {}), false);
  assert.equal(getCurrentStudyActivity(state)?.activityId, h.queue[1]?.activityId, "next item differs from the skipped item");
  assert.equal(getMasteryWorkClock(), before);
  assert.equal(h.calls.some(call => call[0] === "next"), true);
});

test("skip changes no mastery evidence, success count, or streak state in persisted state", () => {
  globalThis.localStorage.clear();
  const equation = { id: "eq_skip", baseFormula: "x = a + b" };
  const topic = { id: "skip_topic", equations: [equation] };
  configureMasteryModel([topic]);
  configureMasteryPool([topic]);
  loadMastery();
  recordAttempt(equation, true, topic);
  const masteryBefore = getMasteryDetails(equation, topic);
  const clockBefore = getMasteryWorkClock();

  const plan = createStudyPlan({
    sessionId: "skip-persist-session",
    topicIds: ["topic-a"],
    recipe: "problem-focus",
    rounds: 2,
    seed: "skip-persist-seed"
  });
  const queue = materializeStudyQueue(plan);
  const initial = createStudySessionState(plan, queue, 100);
  const first = getCurrentStudyActivity(initial);
  assert.ok(first);
  const presented = markStudyActivityPresented(initial, first.activityId, 110);
  assert.equal(presented.success, true);
  const skipped = completeStudyActivity(presented.state, {
    activityId: first.activityId,
    type: first.type,
    status: "skipped"
  }, 120);
  assert.equal(skipped.success, true);
  const serialized = JSON.stringify(skipped.state);
  assert.doesNotMatch(serialized, /"streak"/);
  assert.doesNotMatch(serialized, /"successCount"/);
  assert.equal(skipped.state.outcomes[0]?.status, "skipped");
  assert.equal((skipped.state.outcomes[0]?.skipEvent as Record<string, unknown>).credit, "none");
  assert.equal(getMasteryWorkClock(), clockBefore);
  assert.deepEqual(getMasteryDetails(equation, topic), masteryBefore);
  assert.equal(validateStudySessionState(skipped.state), true);
});

test("repeated skips stop the loop with a skip-limit summary and a clear next action", () => {
  const h = createSkipHarness(5);
  for (let skipIndex = 0; skipIndex < 2; skipIndex++) {
    const current = getCurrentStudyActivity(h.state());
    assert.ok(current, "current activity must exist before skip " + skipIndex);
    const presented = markStudyActivityPresented(h.state(), current.activityId, 200 + skipIndex);
    assert.equal(presented.success, true);
    h.services.setState(presented.state);
    const result = completeStudyActivityLifecycle("skipped", {}, current.activityId, h.services);
    assert.equal(result.success, true);
  }
  const state = h.state();
  assert.equal(state.status, "ended");
  assert.equal(state.endReason, "skip-limit");
  assert.equal(state.outcomes.length, 2);
  assert.ok(state.outcomes.every(outcome => outcome.status === "skipped"));
  assert.equal(state.cursor, 2);
  assert.equal(state.queue.length, 5, "remaining planned items stay in the persisted queue");
  assert.equal(validateStudySessionState(state), true);
  assert.equal(getStudySessionSummaryHeading("study", "skip-limit"), "Study session ended after repeated skips");
  assert.match(getStudySessionEndExplanation("skip-limit", "study"), /no mastery credit/i);
  assert.equal(h.calls.some(call => call[0] === "summary"), true);
  assert.equal(h.calls.filter(call => call[0] === "next").length, 1, "the second skip opens the summary instead of another item");
});

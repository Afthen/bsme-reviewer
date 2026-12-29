import test from "node:test";
import assert from "node:assert/strict";
import { createStudyPlan, createStudySessionState, materializeStudyQueue } from "../src/core/study/study_session.js";
import { completeStudyActivityLifecycle, finishStudySessionEarly, expireStudyTestSession } from "../src/core/study/study_session_completion.js";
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
test("Test timeout preserves an already submitted MCQ exam outcome before ending the session", () => {
    const plan = createStudyPlan({
        sessionId: "timeout-session", topicIds: [], mcqBankIds: ["bank-a"],
        recipe: [{ type: "mcq", bankId: "bank-a" }, { type: "mcq", bankId: "bank-a" }],
        eligibleActivityTypes: ["mcq"], selectedActivityTypes: ["mcq"],
        launchMode: "test", testTimeLimitSeconds: 30, seed: "timeout-seed"
    });
    const queue = materializeStudyQueue(plan);
    const initial = createStudySessionState(plan, queue, 1000);
    const state = {
        ...initial,
        presentedActivityId: queue[0].activityId,
        currentActivityState: {
            activityId: queue[0].activityId,
            mcq: { mcqMode: "exam", phase: "summary", examSubmitted: true, result: { score: 8, total: 10 } }
        }
    };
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
        renderNextActivity: () => calls.push(["next"]),
        now: () => initial.testDeadlineAt
    };
    const result = expireStudyTestSession(services);
    assert.equal(result.success, true);
    assert.equal(result.state.status, "ended");
    assert.equal(result.state.endReason, "test-timeout");
    assert.equal(result.state.outcomes[0].submittedBeforeDeadline, true);
    assert.equal(result.state.outcomes[0].score, 8);
    assert.deepEqual(calls.map(call => call[0]), ["stop-timer", "cancel-mcq", "state", "state", "persist", "summary"]);
});
test("Test timeout without a submitted exam records no fabricated MCQ completion", () => {
    const h = createHarness("problem");
    const state = { ...h.getState(), testDeadlineAt: 1000 };
    h.services.getState = () => state;
    h.services.now = () => 1000;
    const result = expireStudyTestSession(h.services);
    assert.equal(result.success, true);
    assert.equal(result.state.endReason, "test-timeout");
    assert.equal(result.state.outcomes.length, 0);
});
test("Test timeout is inert without an active deadline", () => {
    const h = createHarness();
    h.services.getState = () => ({ ...h.getState(), status: "paused" });
    assert.equal(expireStudyTestSession(h.services), null);
    assert.deepEqual(h.calls, []);
});

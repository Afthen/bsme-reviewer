import test from "node:test";
import assert from "node:assert/strict";
import { coordinateStudyActivity } from "../src/ui/study/study_activity_coordinator.js";
function createServices(overrides = {}) {
    const calls = [];
    const topic = { id: "topic-a" };
    const problem = { id: "problem-a" };
    const prepared = { topic, problem, selectedEquationIds: ["eq-1"] };
    const services = {
        setCurrentActivity: activity => calls.push(["current", activity]),
        renderSummary: () => calls.push(["summary"]),
        resetStudyView: () => calls.push(["reset"]),
        renderSessionBar: () => calls.push(["bar"]),
        renderUnitConversion: activity => calls.push(["unit", activity]),
        renderMcq: async (activity) => calls.push(["mcq", activity]),
        prepareProblem: async (activity) => { calls.push(["prepare", activity]); return prepared; },
        setProblemContext: (...args) => calls.push(["context", ...args]),
        showProblem: () => calls.push(["problem"]),
        markPresented: id => calls.push(["presented", id]),
        buildEquationSelectionExercise: value => ({ problem: value }),
        getStudyRoot: () => ({ id: "study-root" }),
        renderEquationSelectionView: (...args) => calls.push(["equation-view", ...args]),
        checkpoint: snapshot => ({ success: true, state: { version: 1 } }),
        setState: state => calls.push(["state", state]),
        persist: () => calls.push(["persist"]),
        recordEquationSelectionAttempt: attempt => calls.push(["attempt", attempt]),
        createContinueButton: callback => calls.push(["continue", callback]),
        dispatchComplete: id => calls.push(["complete", id]),
        setActivePanel: panel => calls.push(["panel", panel]),
        ...overrides
    };
    return { services, calls, topic, problem, prepared };
}
test("empty queue routes to the shared Study summary without touching activity views", async () => {
    const h = createServices();
    await coordinateStudyActivity(null, h.services);
    assert.deepEqual(h.calls, [["summary"]]);
});
test("unit conversion routes through its existing activity engine", async () => {
    const h = createServices();
    const activity = { activityId: "unit-1", type: "unit-conversion" };
    await coordinateStudyActivity(activity, h.services);
    assert.deepEqual(h.calls.map(call => call[0]), ["current", "reset", "bar", "unit"]);
});
test("MCQ routes through its async activity renderer", async () => {
    const h = createServices();
    const activity = { activityId: "mcq-1", type: "mcq" };
    await coordinateStudyActivity(activity, h.services);
    assert.deepEqual(h.calls.map(call => call[0]), ["current", "reset", "bar", "mcq"]);
});
test("problem activity restores context, presents the problem, and marks it presented", async () => {
    const h = createServices();
    const activity = { activityId: "problem-1", type: "problem" };
    await coordinateStudyActivity(activity, h.services);
    assert.deepEqual(h.calls.map(call => call[0]), [
        "current", "reset", "bar", "prepare", "context", "panel", "problem", "presented"
    ]);
    assert.deepEqual(h.calls[4], ["context", h.topic, h.problem]);
});
test("equation selection persists independent checkpoints and dispatches completion", async () => {
    const h = createServices();
    const activity = { activityId: "equation-1", type: "equation-selection" };
    await coordinateStudyActivity(activity, h.services);
    const view = h.calls.find(call => call[0] === "equation-view");
    assert.ok(view);
    const options = view[3];
    options.onSnapshot(["eq-2"]);
    options.onAttempt({ masteryId: "eq-path", success: true, eventId: "attempt-1" });
    options.onComplete();
    const continueButton = h.calls.find(call => call[0] === "continue");
    continueButton[1]();
    assert.deepEqual(h.calls.map(call => call[0]), [
        "current", "reset", "bar", "prepare", "context", "equation-view",
        "panel", "presented", "state", "persist", "attempt", "continue", "complete"
    ]);
    assert.equal(h.calls.find(call => call[0] === "complete")[1], "equation-1");
});
test("problem preparation can become stale without rendering or marking a later queue item", async () => {
    const h = createServices({ prepareProblem: async () => null });
    const activity = { activityId: "stale-problem", type: "problem" };
    await coordinateStudyActivity(activity, h.services);
    assert.deepEqual(h.calls.map(call => call[0]), ["current", "reset", "bar"]);
});
test("activity recovery ignores failures from a stale queue item", async () => {
    const { renderStudyActivityWithRecovery } = await import("../src/ui/study/study_activity_coordinator.js");
    const calls = [];
    const error = new Error("late network response");
    const result = await renderStudyActivityWithRecovery({
        getCurrentActivityId: () => "activity-old",
        isCurrentActiveActivity: () => false,
        recordPreparationFailure: () => { calls.push("record"); return { success: false, reason: "stale" }; },
        getFailureCount: () => 0,
        setState: () => calls.push("state"),
        persist: () => calls.push("persist"),
        renderActivityError: () => calls.push("error"),
        renderUnsafe: async () => { throw error; },
        retryLimit: 3
    });
    assert.equal(result.error, error);
    assert.deepEqual(calls, []);
});
test("activity recovery checkpoints current failures and offers retry before the limit", async () => {
    const { renderStudyActivityWithRecovery } = await import("../src/ui/study/study_activity_coordinator.js");
    const calls = [];
    const error = new Error("temporary preparation failure");
    const result = await renderStudyActivityWithRecovery({
        getCurrentActivityId: () => "activity-current",
        isCurrentActiveActivity: () => true,
        recordPreparationFailure: id => { calls.push(["record", id]); return { success: true, state: { version: 2 } }; },
        getFailureCount: () => 1,
        setState: state => calls.push(["state", state]),
        persist: () => calls.push(["persist"]),
        renderActivityError: (value, retry) => calls.push(["error", value, retry]),
        renderUnsafe: async () => { throw error; },
        retryLimit: 3
    });
    assert.equal(result.reason, "activity_preparation_failed");
    assert.deepEqual(calls.map(call => call[0]), ["record", "state", "persist", "error"]);
    assert.equal(calls[3][1], error);
    assert.equal(calls[3][2], undefined);
});
test("activity recovery stops offering retries at the configured limit without consuming work", async () => {
    const { renderStudyActivityWithRecovery } = await import("../src/ui/study/study_activity_coordinator.js");
    const calls = [];
    await renderStudyActivityWithRecovery({
        getCurrentActivityId: () => "activity-current",
        isCurrentActiveActivity: () => true,
        recordPreparationFailure: () => ({ success: false, reason: "retry_limit_reached" }),
        getFailureCount: () => 3,
        setState: () => calls.push("state"),
        persist: () => calls.push("persist"),
        renderActivityError: (error, retry) => calls.push(["error", error.message, retry]),
        renderUnsafe: async () => { throw new Error("offline"); },
        retryLimit: 3
    });
    assert.equal(calls.length, 1);
    assert.match(calls[0][1], /No question slot was consumed/);
    assert.equal(calls[0][2], null);
});

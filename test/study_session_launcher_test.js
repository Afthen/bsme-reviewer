import test from "node:test";
import assert from "node:assert/strict";
import { launchStudySession } from "../src/core/study/study_session_launcher.js";
function createServices(overrides = {}) {
    let state = null;
    let pending = false;
    const calls = [];
    const services = {
        getState: () => state,
        isPending: () => pending,
        setPending: value => { pending = value; calls.push(["pending", value]); },
        clearArchivedProblemSessions: () => calls.push(["clear-archive"]),
        getSelectedMcqSets: async (ids) => {
            calls.push(["banks", ids]);
            return [{ id: "bank-a", questions: [{ id: "q-1" }, { id: "q-2" }] }];
        },
        selectMcqQuestions: (banks, count, seed) => {
            calls.push(["select", banks.map(bank => bank.id), count, seed]);
            return [{ bankId: "bank-a", questionId: "q-2" }];
        },
        setState: value => { state = value; calls.push(["state", value]); },
        setCurrentActivity: value => calls.push(["current", value]),
        persist: () => calls.push(["persist"]),
        startTimer: () => calls.push(["timer"]),
        renderCurrentActivity: async () => calls.push(["render"]),
        renderActivityError: (error, retry) => calls.push(["error", error, retry]),
        renderStudyHome: () => calls.push(["home"]),
        now: () => 1234,
        random: () => 0.25,
        ...overrides
    };
    return { services, calls, getState: () => state, getPending: () => pending };
}
test("mixed Study launch creates one canonical plan and persists before rendering", async () => {
    const harness = createServices();
    const result = await launchStudySession({
        activityTypes: ["problem", "mcq"],
        selectedActivityTypes: ["problem", "mcq"],
        topicIds: ["topic-a"],
        selectedMcqIds: ["bank-a"],
        launchMode: "test",
        questionQuota: 12,
        testTimerSeconds: 900
    }, harness.services);
    assert.equal(result.success, true);
    assert.equal(harness.getState().status, "active");
    assert.equal(harness.getState().plan.launchMode, "test");
    assert.equal(harness.getState().plan.questionQuota, 12);
    assert.equal(harness.getState().plan.testTimeLimitSeconds, 900);
    assert.deepEqual(harness.getState().plan.mcqQuestions, [{ bankId: "bank-a", questionId: "q-2" }]);
    assert.deepEqual(harness.calls.map(call => call[0]), [
        "clear-archive", "pending", "banks", "select", "state", "current", "persist", "timer", "render", "pending"
    ]);
    assert.equal(harness.getPending(), false);
});
test("Study launch clamps the quota and skips MCQ loading when no MCQ activity is selected", async () => {
    const harness = createServices();
    const result = await launchStudySession({
        activityTypes: ["problem"],
        selectedActivityTypes: ["problem", "mcq"],
        topicIds: ["topic-a"],
        selectedMcqIds: ["bank-a"],
        launchMode: "study",
        questionQuota: Number.NaN,
        testTimerSeconds: 0
    }, harness.services);
    assert.equal(result.success, true);
    assert.equal(harness.getState().plan.questionQuota, 1);
    assert.equal(harness.getState().plan.testTimeLimitSeconds, 0);
    assert.equal(harness.calls.some(call => call[0] === "banks" || call[0] === "select"), false);
});
test("active, paused, or pending sessions cannot be launched twice", async () => {
    for (const state of [
        { status: "active" },
        { status: "paused" },
        null
    ]) {
        const harness = createServices({
            getState: () => state,
            isPending: () => state === null
        });
        const result = await launchStudySession({
            activityTypes: ["problem"], selectedActivityTypes: ["problem"],
            topicIds: ["topic-a"], selectedMcqIds: [], launchMode: "study",
            questionQuota: 5, testTimerSeconds: 0
        }, harness.services);
        assert.deepEqual(result, { success: false, reason: "session_already_active" });
        assert.equal(harness.calls.length, 0);
    }
});
test("failed session launch reports the failure, offers an activity retry, and clears pending state", async () => {
    const failure = new Error("No eligible activity could be prepared.");
    let renderAttempts = 0;
    const harness = createServices({
        renderCurrentActivity: async () => {
            renderAttempts++;
            if (renderAttempts === 1)
                throw failure;
        }
    });
    const result = await launchStudySession({
        activityTypes: ["problem"], selectedActivityTypes: ["problem"],
        topicIds: ["topic-a"], selectedMcqIds: [], launchMode: "study",
        questionQuota: 5, testTimerSeconds: 0
    }, harness.services);
    assert.equal(result.success, false);
    assert.equal(result.reason, "session_start_failed");
    assert.equal(result.error, failure);
    const errorCall = harness.calls.find(call => call[0] === "error");
    assert.equal(errorCall[1], failure);
    assert.equal(typeof errorCall[2], "function");
    await errorCall[2]();
    assert.equal(renderAttempts, 2, "the Retry activity action must retry the current activity, not return to the launcher");
    assert.equal(harness.calls.some(call => call[0] === "home"), false);
    assert.equal(harness.calls.at(-1)[0], "pending");
    assert.equal(harness.calls.at(-1)[1], false);
});

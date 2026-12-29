import test from "node:test";
import assert from "node:assert/strict";
import { StudySessionTimer } from "../src/core/study/study_session_timer.js";
function createTimer(initialState, now = 1000) {
    let state = initialState;
    let nextHandle = 1;
    const callbacks = new Map();
    const cleared = [];
    const rendered = [];
    let timeouts = 0;
    const timer = new StudySessionTimer({
        getState: () => state,
        renderRemainingTime: seconds => rendered.push(seconds),
        onTimeout: () => {
            timeouts += 1;
            if (state)
                state = { ...state, status: "ended" };
        },
        now: () => now,
        setInterval: (callback, intervalMs) => {
            const handle = nextHandle++;
            callbacks.set(handle, { callback, intervalMs });
            return handle;
        },
        clearInterval: handle => {
            cleared.push(handle);
            callbacks.delete(handle);
        }
    });
    return {
        timer,
        callbacks,
        cleared,
        rendered,
        get timeouts() { return timeouts; },
        setNow(value) { now = value; },
        setState(value) { state = value; }
    };
}
test("Test timer renders immediately and checks the deadline every 250 milliseconds", () => {
    const harness = createTimer({
        status: "active",
        testDeadlineAt: 6500
    });
    harness.timer.start();
    assert.deepEqual(harness.rendered, [6]);
    assert.equal(harness.callbacks.size, 1);
    const scheduled = [...harness.callbacks.values()][0];
    assert.equal(scheduled.intervalMs, 250);
    harness.setNow(6500);
    scheduled.callback();
    assert.deepEqual(harness.rendered, [6, 0]);
    assert.equal(harness.timeouts, 1);
    assert.equal(harness.callbacks.size, 0);
});
test("timer start replaces an existing interval and stop is idempotent", () => {
    const harness = createTimer({ status: "active", testDeadlineAt: 5000 });
    harness.timer.start();
    harness.timer.start();
    assert.deepEqual(harness.cleared, [1]);
    assert.equal(harness.callbacks.size, 1);
    harness.timer.stop();
    harness.timer.stop();
    assert.deepEqual(harness.cleared, [1, 2]);
    assert.equal(harness.callbacks.size, 0);
});
test("paused, ended, and untimed sessions do not schedule a deadline interval", () => {
    for (const state of [
        { status: "paused", testDeadlineAt: 5000 },
        { status: "ended", testDeadlineAt: 5000 },
        { status: "active", testDeadlineAt: null }
    ]) {
        const harness = createTimer(state);
        harness.timer.start();
        assert.equal(harness.callbacks.size, 0);
        assert.deepEqual(harness.rendered, []);
    }
});

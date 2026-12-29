/**
 * Focused tests for MCQ countdown and duration formatting.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createMcqTimer, formatClock, secondsToDigitBuffer, formatDigitBuffer, digitBufferToSeconds, formatTimeTrimmed } from "../src/ui/mcq/mcq_timer.js";
test("clock formatting retains hour-aware and compact duration semantics", () => {
    assert.equal(formatClock(0), "00:00");
    assert.equal(formatClock(65), "01:05");
    assert.equal(formatClock(3661), "1:01:01");
    assert.equal(formatTimeTrimmed(0), "0");
    assert.equal(formatTimeTrimmed(5), "0:05");
    assert.equal(formatTimeTrimmed(65), "1:05");
    assert.equal(formatTimeTrimmed(3661), "1:01:01");
});
test("study and exam digit buffers round-trip their configured durations", () => {
    const study = secondsToDigitBuffer(125, "study");
    const exam = secondsToDigitBuffer(3725, "exam");
    assert.equal(study, "0205");
    assert.equal(exam, "010205");
    assert.equal(formatDigitBuffer(study, "study"), "02:05");
    assert.equal(formatDigitBuffer(exam, "exam"), "01:02:05");
    assert.equal(digitBufferToSeconds(study, "study"), 125);
    assert.equal(digitBufferToSeconds(exam, "exam"), 3725);
});
test("Study mode never enables an MCQ-owned countdown", () => {
    const timer = createMcqTimer({
        getPhase: () => "active",
        getMode: () => "study",
        getExamTimerSeconds: () => 0
    });
    assert.equal(timer.isEnabled(), false);
});
test("leaving the MCQ view stops the countdown without expiring it", () => {
    const original = {
        setInterval: globalThis.setInterval,
        clearInterval: globalThis.clearInterval,
        document: globalThis.document
    };
    let tick;
    let cleared = false;
    let expired = false;
    globalThis.setInterval = fn => { tick = fn; return 11; };
    globalThis.clearInterval = id => { if (id === 11)
        cleared = true; };
    globalThis.document = {
        getElementById: id => id === "view-mcq"
            ? { classList: { contains: () => false } }
            : null
    };
    try {
        const timer = createMcqTimer({ getPhase: () => "active" });
        timer.startCountdown(10, () => { expired = true; });
        tick();
        assert.equal(cleared, true);
        assert.equal(expired, false);
        assert.equal(timer.getRemainingSeconds(), 10);
    }
    finally {
        globalThis.setInterval = original.setInterval;
        globalThis.clearInterval = original.clearInterval;
        if (original.document === undefined)
            delete globalThis.document;
        else
            globalThis.document = original.document;
    }
});
test("pause toggling changes only the MCQ timer state", () => {
    let paused = false;
    const timer = createMcqTimer({
        getPhase: () => "active",
        getPaused: () => paused,
        setPaused: value => { paused = value; }
    });
    assert.equal(timer.togglePause(), true);
    assert.equal(paused, true);
    assert.equal(timer.togglePause(), false);
    assert.equal(paused, false);
});
test("elapsed MCQ session time can be restored from a persisted Study snapshot", () => {
    const timer = createMcqTimer();
    timer.beginSession();
    timer.setElapsedSeconds(73);
    assert.equal(timer.getElapsedSeconds(), 73);
});

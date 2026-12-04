/**
 * Focused tests for MCQ countdown and duration formatting.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  createMcqTimer,
  formatClock,
  secondsToDigitBuffer,
  formatDigitBuffer,
  digitBufferToSeconds,
  formatTimeTrimmed
} from "../src/ui/mcq_timer.js";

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

test("paused countdown preserves remaining time and expires exactly once", () => {
  const original = {
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    document: globalThis.document
  };
  let tick;
  let clearCount = 0;
  let paused = false;
  let expiries = 0;
  const pill = { textContent: "", classList: { toggle() {} } };
  globalThis.setInterval = fn => { tick = fn; return 7; };
  globalThis.clearInterval = id => { if (id === 7) clearCount++; };
  globalThis.document = {
    getElementById(id) {
      if (id === "view-mcq") return { classList: { contains: name => name === "active" } };
      if (id === "mcq-timer-pill") return pill;
      return null;
    }
  };
  try {
    const timer = createMcqTimer({
      getPhase: () => "active",
      getMode: () => "study",
      getPaused: () => paused,
      getStudyTimerSeconds: () => 2
    });
    timer.startCountdown(2, () => expiries++);
    assert.equal(timer.getRemainingSeconds(), 2);
    paused = true;
    tick();
    assert.equal(timer.getRemainingSeconds(), 2);
    paused = false;
    tick();
    assert.equal(timer.getRemainingSeconds(), 1);
    tick();
    assert.equal(timer.getRemainingSeconds(), 0);
    assert.equal(timer.isLocked(), true);
    assert.equal(expiries, 1);
    assert.ok(clearCount >= 1);
  } finally {
    globalThis.setInterval = original.setInterval;
    globalThis.clearInterval = original.clearInterval;
    if (original.document === undefined) delete globalThis.document;
    else globalThis.document = original.document;
  }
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
  globalThis.clearInterval = id => { if (id === 11) cleared = true; };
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
  } finally {
    globalThis.setInterval = original.setInterval;
    globalThis.clearInterval = original.clearInterval;
    if (original.document === undefined) delete globalThis.document;
    else globalThis.document = original.document;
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

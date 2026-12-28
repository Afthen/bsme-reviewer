import test from "node:test";
import assert from "node:assert/strict";
import { validateMcqStudySnapshot } from "../src/ui/mcq_view.js";

function createMcqStudySnapshot(overrides = {}) {
  return {
    version: 1,
    phase: "active",
    mcqMode: "study",
    currentIndex: 0,
    studyBatchSize: 1,
    studyLauncherBatchSize: 1,
    examTimerSeconds: 0,
    examPooledBatchSize: null,
    examSubmitted: false,
    remainingSeconds: 0,
    elapsedSeconds: 0,
    sessionItems: [{
      setId: "bank-a",
      questionId: "question-a",
      sourceFingerprint: "source-fingerprint",
      displayedOptionIndices: [0, 1, 2]
    }],
    answers: { "0": "C" },
    timedOutItems: [],
    result: null,
    ...overrides
  };
}

test("persisted MCQ snapshots reject malformed answer keys, letters, and projections", () => {
  const valid = createMcqStudySnapshot();
  assert.equal(validateMcqStudySnapshot(valid), true);
  assert.equal(validateMcqStudySnapshot({
    ...valid,
    sessionItems: [{ ...valid.sessionItems[0], questionId: 1 }]
  }), false, "Persisted projection IDs use canonical strings even when source bank IDs are numeric.");
  assert.equal(validateMcqStudySnapshot({ ...valid, answers: { "00": "A" } }), false);
  assert.equal(validateMcqStudySnapshot({ ...valid, answers: { "0": "Z" } }), false);
  assert.equal(validateMcqStudySnapshot({ ...valid, answers: { "1": "A" } }), false);
  assert.equal(validateMcqStudySnapshot({
    ...valid,
    sessionItems: [{ ...valid.sessionItems[0], displayedOptionIndices: [0, 0, 2] }]
  }), false);
  assert.equal(validateMcqStudySnapshot({ ...valid, timedOutItems: [0, 0] }), false);
});

test("persisted MCQ answers must fit the restored question's displayed choice list", () => {
  const snapshot = createMcqStudySnapshot({ answers: { "0": "C" } });
  assert.equal(validateMcqStudySnapshot(snapshot), true);
  assert.equal(validateMcqStudySnapshot(snapshot, [{ options: ["A", "B", "C"] }]), true);
  assert.equal(validateMcqStudySnapshot(snapshot, [{ options: ["A", "B"] }]), false);
  assert.equal(validateMcqStudySnapshot(
    { ...snapshot, answers: { "0": "B" } },
    [{ options: ["A", "B"] }]
  ), true);
});

test("persisted MCQ snapshot phase and mode fields must describe a reachable state", () => {
  const active = createMcqStudySnapshot();
  const summary = {
    ...active,
    phase: "summary",
    result: { correct: 1, total: 1, answered: 1, unanswered: 0 }
  };
  assert.equal(validateMcqStudySnapshot(active), true);
  assert.equal(validateMcqStudySnapshot(summary), true);
  assert.equal(validateMcqStudySnapshot({ ...active, phase: "summary" }), false);
  assert.equal(validateMcqStudySnapshot({
    ...summary,
    phase: "active"
  }), false);
  assert.equal(validateMcqStudySnapshot({ ...active, examSubmitted: true }), false);
  assert.equal(validateMcqStudySnapshot({
    ...active,
    examTimerSeconds: 60
  }), false);
  assert.equal(validateMcqStudySnapshot({
    ...active,
    examPooledBatchSize: 1
  }), false);
  assert.equal(validateMcqStudySnapshot({
    ...active,
    timedOutItems: [0]
  }), false);
  assert.equal(validateMcqStudySnapshot({
    ...summary,
    mcqMode: "exam",
    examSubmitted: true
  }), true);
  assert.equal(validateMcqStudySnapshot({
    ...summary,
    mcqMode: "exam",
    examSubmitted: false
  }), false);
});

test("persisted summary totals must agree with restored answers and choice identities", () => {
  const snapshot = {
    ...createMcqStudySnapshot(),
    phase: "summary",
    result: { correct: 1, total: 1, answered: 1, unanswered: 0 }
  };
  const restored = [{
    options: ["A", "B", "C"],
    answer: "C"
  }];
  assert.equal(validateMcqStudySnapshot(snapshot, restored), true);
  assert.equal(validateMcqStudySnapshot({
    ...snapshot,
    result: { ...snapshot.result, correct: 0 }
  }, restored), false);
  assert.equal(validateMcqStudySnapshot({
    ...snapshot,
    result: { ...snapshot.result, answered: 0, unanswered: 1 }
  }, restored), false);
});

test("persisted MCQ snapshots preserve an optional stable session identity", () => {
  const valid = createMcqStudySnapshot({ sessionId: "study-session:activity-1" });
  assert.equal(validateMcqStudySnapshot(valid), true);
  assert.equal(validateMcqStudySnapshot({ ...valid, sessionId: "" }), false);
  assert.equal(validateMcqStudySnapshot({ ...valid, sessionId: 42 }), false);
});

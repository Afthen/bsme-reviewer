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

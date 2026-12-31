import test from "node:test";
import assert from "node:assert/strict";

import {
  computeLearningCheck,
  classifyDelayedAttempts,
  isEligibleAttempt
} from "@core/learning/learning_check.js";

test("computeLearningCheck reports first and delayed counts", () => {
  const result = computeLearningCheck([
    { correct: true },
    { correct: false },
    { correct: true, delayed: true },
    { correct: false, delayed: true }
  ]);
  assert.equal(result.firstAttemptsCorrect, 1);
  assert.equal(result.firstAttemptsTotal, 2);
  assert.equal(result.delayedAttemptsCorrect, 1);
  assert.equal(result.delayedAttemptsTotal, 2);
  assert.equal(result.hasEnoughData, true);
  assert.equal(result.summary, "First attempts: 1 of 2 correct. Delayed recall after 3 or more days: 1 of 2.");
});

test("computeLearningCheck excludes assisted, revealed, skipped, abandoned", () => {
  const result = computeLearningCheck([
    { correct: true, assisted: true },
    { correct: true, revealed: true },
    { correct: true, skipped: true },
    { correct: true, abandoned: true },
    { correct: true }
  ]);
  assert.equal(result.firstAttemptsTotal, 1);
  assert.equal(result.firstAttemptsCorrect, 1);
  assert.equal(result.hasEnoughData, false);
  assert.equal(result.summary, "Not enough attempts yet to show this.");
});

test("computeLearningCheck empty state when no delayed attempts", () => {
  const result = computeLearningCheck([{ correct: true }, { correct: true }]);
  assert.equal(result.delayedAttemptsTotal, 0);
  assert.equal(result.hasEnoughData, false);
  assert.equal(result.summary, "Not enough attempts yet to show this.");
});

test("isEligibleAttempt returns false for assisted attempts", () => {
  assert.equal(isEligibleAttempt({ correct: true, assisted: true }), false);
  assert.equal(isEligibleAttempt({ correct: true }), true);
});

test("classifyDelayedAttempts marks attempts 3+ days apart as delayed", () => {
  const now = 10 * 86400000;
  const attempts = classifyDelayedAttempts([
    { questionId: "q1", submittedAt: 0, correct: true },
    { questionId: "q1", submittedAt: 2 * 86400000, correct: true },
    { questionId: "q1", submittedAt: 5 * 86400000, correct: false }
  ]);
  assert.equal(attempts.length, 3);
  assert.equal(attempts[0]?.delayed, false);
  assert.equal(attempts[1]?.delayed, false);
  assert.equal(attempts[2]?.delayed, true);
});

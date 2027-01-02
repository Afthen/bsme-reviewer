import test from "node:test";
import assert from "node:assert/strict";
import {
  LEARNER_MODES,
  TEST_TIME_LIMIT_SECONDS,
  clampQuestionCount,
  isLearnerMode,
  launchModeForLearnerMode,
  normalizeLearnerMode,
  normalizeQuestionCountForMode,
  questionBoundsForMode
} from "@core/study/learning_modes.js";
import { computeTestSessionResult } from "@core/study/test_session_result.js";

test("learner modes are Home, Study, Review and Test with a safe default", () => {
  assert.deepEqual([...LEARNER_MODES], ["home", "study", "review", "test"]);
  for (const mode of LEARNER_MODES) assert.equal(isLearnerMode(mode), true);
  assert.equal(isLearnerMode("practice"), false);
  assert.equal(normalizeLearnerMode("test"), "test");
  assert.equal(normalizeLearnerMode("unknown"), "home");
  assert.equal(normalizeLearnerMode(null), "home");
});

test("Review keeps 5 to 10 questions and Test keeps 10 to 20 with no clock", () => {
  const review = questionBoundsForMode("review");
  assert.deepEqual({ min: review.min, max: review.max, fallback: review.fallback }, { min: 5, max: 10, fallback: 10 });
  assert.equal(questionBoundsForMode("home").min, 5);
  const testBounds = questionBoundsForMode("test");
  assert.deepEqual({ min: testBounds.min, max: testBounds.max, fallback: testBounds.fallback }, { min: 10, max: 20, fallback: 10 });
  assert.equal(TEST_TIME_LIMIT_SECONDS, 0);
  assert.equal(normalizeQuestionCountForMode("review", 2), 5);
  assert.equal(normalizeQuestionCountForMode("review", 25), 10);
  assert.equal(normalizeQuestionCountForMode("test", 4), 10);
  assert.equal(normalizeQuestionCountForMode("test", 99), 20);
  assert.equal(normalizeQuestionCountForMode("test", Number.NaN), 10);
  assert.equal(clampQuestionCount(12.9, 5, 10, 10), 10);
});

test("Test maps to the graded launch mode and Review maps to practice", () => {
  assert.equal(launchModeForLearnerMode("test"), "test");
  assert.equal(launchModeForLearnerMode("review"), "study");
  assert.equal(launchModeForLearnerMode("home"), "study");
  assert.equal(launchModeForLearnerMode("study"), "study");
});

test("Test session result grades over the planned queue and skips unearned items", () => {
  const base = {
    queue: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"],
    outcomes: [
      { activityId: "a", type: "problem", status: "completed", correct: 1, total: 1 },
      { activityId: "b", type: "problem", status: "completed", correct: 1, total: 1 },
      { activityId: "c", type: "problem", status: "completed", correct: 0, total: 1 },
      { activityId: "d", type: "mcq", status: "completed", correct: 1, total: 1 },
      { activityId: "e", type: "problem", status: "skipped" },
      { activityId: "f", type: "problem", status: "completed", correct: 1, total: 1 },
      { activityId: "g", type: "problem", status: "completed", correct: 1, total: 1 },
      { activityId: "h", type: "problem", status: "completed", correct: 1, total: 1 },
      { activityId: "i", type: "problem", status: "completed", correct: 1, total: 1 },
      { activityId: "j", type: "problem", status: "completed", correct: 1, total: 1 }
    ]
  };
  const result = computeTestSessionResult(base);
  assert.equal(result.total, 10);
  assert.equal(result.correct, 8);
  assert.equal(result.passed, true);

  const short = computeTestSessionResult({ queue: ["a", "b"], outcomes: [{ activityId: "a", type: "problem", status: "completed", correct: 2, total: 2 }] });
  assert.equal(short.total, 2);
  assert.equal(short.passed, false);
});

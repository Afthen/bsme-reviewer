/** Top-level learner modes over one topic scope: Home, Study, Review and Test. */
export const LEARNER_MODES = Object.freeze(["home", "study", "review", "test"] as const);

export type LearnerMode = (typeof LEARNER_MODES)[number];

export const REVIEW_QUESTION_MIN = 5;
export const REVIEW_QUESTION_MAX = 10;
export const REVIEW_QUESTION_DEFAULT = 10;
export const TEST_QUESTION_MIN = 10;
export const TEST_QUESTION_MAX = 20;
export const TEST_QUESTION_DEFAULT = 10;
/** Test mode has no clock; the engine still accepts a zero limit. */
export const TEST_TIME_LIMIT_SECONDS = 0;

export interface QuestionCountBounds {
  readonly min: number;
  readonly max: number;
  readonly fallback: number;
  readonly label: string;
}

export function isLearnerMode(value: unknown): value is LearnerMode {
  return typeof value === "string" && (LEARNER_MODES as readonly string[]).includes(value);
}

export function normalizeLearnerMode(value: unknown): LearnerMode {
  return isLearnerMode(value) ? value : "home";
}

export function clampQuestionCount(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  const truncated = Math.trunc(value);
  if (truncated < min) return min;
  if (truncated > max) return max;
  return truncated;
}

export function normalizeReviewQuestionCount(value: unknown): number {
  return clampQuestionCount(value, REVIEW_QUESTION_MIN, REVIEW_QUESTION_MAX, REVIEW_QUESTION_DEFAULT);
}

export function normalizeTestQuestionCount(value: unknown): number {
  return clampQuestionCount(value, TEST_QUESTION_MIN, TEST_QUESTION_MAX, TEST_QUESTION_DEFAULT);
}

export function questionBoundsForMode(mode: LearnerMode): QuestionCountBounds {
  if (mode === "test") {
    return {
      min: TEST_QUESTION_MIN,
      max: TEST_QUESTION_MAX,
      fallback: TEST_QUESTION_DEFAULT,
      label: "Questions per Test"
    };
  }
  if (mode === "home" || mode === "review") {
    return {
      min: REVIEW_QUESTION_MIN,
      max: REVIEW_QUESTION_MAX,
      fallback: REVIEW_QUESTION_DEFAULT,
      label: "Questions per Review"
    };
  }
  return {
    min: 1,
    max: 10000,
    fallback: 10,
    label: "Questions per session"
  };
}

/** Engine launch mode used by Review (practice with support) and Test (graded). */
export function launchModeForLearnerMode(mode: LearnerMode): "study" | "test" {
  return mode === "test" ? "test" : "study";
}

export function normalizeQuestionCountForMode(mode: LearnerMode, value: unknown): number {
  const bounds = questionBoundsForMode(mode);
  return clampQuestionCount(value, bounds.min, bounds.max, bounds.fallback);
}

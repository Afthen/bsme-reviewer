import { isPassingTestAttempt } from "@core/mastery/test_mastery.js";
import type { StudySessionState } from "./study_session.js";

export interface TestSessionResult {
  readonly correct: number;
  readonly total: number;
  readonly score: number;
  readonly passed: boolean;
}

/**
 * Grade one ended Test session from its recorded outcomes. Unanswered, skipped
 * and abandoned items contribute zero out of the planned queue length.
 */
export function computeTestSessionResult(state: StudySessionState): TestSessionResult {
  const total = Array.isArray(state.queue) && state.queue.length > 0 ? state.queue.length : state.outcomes.length;
  let correct = 0;
  for (const outcome of state.outcomes) {
    if (outcome.status !== "completed") continue;
    const rawCorrect = outcome.correct;
    const rawTotal = outcome.total;
    if (typeof rawCorrect === "number" && Number.isFinite(rawCorrect) &&
        typeof rawTotal === "number" && Number.isFinite(rawTotal) && rawTotal > 0) {
      correct += Math.max(0, Math.min(rawTotal, rawCorrect)) / rawTotal;
    }
  }
  const boundedCorrect = total > 0 ? Math.max(0, Math.min(total, correct)) : 0;
  const score = total > 0 ? boundedCorrect / total : 0;
  return {
    correct: boundedCorrect,
    total,
    score,
    passed: total > 0 && isPassingTestAttempt(boundedCorrect, total)
  };
}

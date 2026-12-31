// Honest learning check: delayed independent retrieval, reported apart from
// immediate practice. Counts only, no score, no trend, no placeholder data.

export interface LearningCheckAttempt {
  readonly correct: boolean;
  readonly assisted?: boolean;
  readonly revealed?: boolean;
  readonly skipped?: boolean;
  readonly abandoned?: boolean;
  readonly delayed?: boolean;
}

export interface LearningCheckResult {
  readonly firstAttemptsCorrect: number;
  readonly firstAttemptsTotal: number;
  readonly delayedAttemptsCorrect: number;
  readonly delayedAttemptsTotal: number;
  readonly hasEnoughData: boolean;
  readonly summary: string;
}

export interface LearningCheckViewModel {
  readonly firstAttemptsCorrect: number;
  readonly firstAttemptsTotal: number;
  readonly delayedAttemptsCorrect: number;
  readonly delayedAttemptsTotal: number;
  readonly hasEnoughData: boolean;
  readonly summary: string;
  readonly nextActionLabel: string;
  readonly nextActionDetail: string;
}

const DELAY_MS = 3 * 24 * 60 * 60 * 1000;

export function isEligibleAttempt(attempt: LearningCheckAttempt): boolean {
  return !attempt.assisted && !attempt.revealed && !attempt.skipped && !attempt.abandoned;
}

export function computeLearningCheck(
  attempts: readonly LearningCheckAttempt[] = []
): LearningCheckResult {
  let firstAttemptsCorrect = 0;
  let firstAttemptsTotal = 0;
  let delayedAttemptsCorrect = 0;
  let delayedAttemptsTotal = 0;
  for (const attempt of attempts ?? []) {
    if (!isEligibleAttempt(attempt)) continue;
    if (attempt.delayed) {
      delayedAttemptsTotal += 1;
      if (attempt.correct) delayedAttemptsCorrect += 1;
    } else {
      firstAttemptsTotal += 1;
      if (attempt.correct) firstAttemptsCorrect += 1;
    }
  }
  const hasEnoughData = firstAttemptsTotal >= 1 && delayedAttemptsTotal >= 1;
  const summary = hasEnoughData
    ? `First attempts: ${firstAttemptsCorrect} of ${firstAttemptsTotal} correct. Delayed recall after 3 or more days: ${delayedAttemptsCorrect} of ${delayedAttemptsTotal}.`
    : "Not enough attempts yet to show this.";
  return {
    firstAttemptsCorrect,
    firstAttemptsTotal,
    delayedAttemptsCorrect,
    delayedAttemptsTotal,
    hasEnoughData,
    summary
  };
}

export interface TimedAttempt {
  readonly questionId: string;
  readonly submittedAt: number;
  readonly correct: boolean;
  readonly assisted?: boolean;
  readonly revealed?: boolean;
  readonly skipped?: boolean;
  readonly abandoned?: boolean;
}

export function classifyDelayedAttempts(
  attempts: readonly TimedAttempt[] = [],
  delayMs: number = DELAY_MS
): LearningCheckAttempt[] {
  const byQuestion = new Map<string, TimedAttempt[]>();
  for (const attempt of attempts ?? []) {
    const list = byQuestion.get(attempt.questionId) ?? [];
    list.push(attempt);
    byQuestion.set(attempt.questionId, list);
  }
  const result: LearningCheckAttempt[] = [];
  for (const list of byQuestion.values()) {
    const sorted = [...list].sort((a, b) => a.submittedAt - b.submittedAt);
    for (let index = 0; index < sorted.length; index += 1) {
      const current = sorted[index]!;
      const previous = index > 0 ? sorted[index - 1] : undefined;
      const delayed = previous !== undefined && current.submittedAt - previous.submittedAt >= delayMs;
      result.push({
        correct: current.correct,
        ...(current.assisted !== undefined ? { assisted: current.assisted } : {}),
        ...(current.revealed !== undefined ? { revealed: current.revealed } : {}),
        ...(current.skipped !== undefined ? { skipped: current.skipped } : {}),
        ...(current.abandoned !== undefined ? { abandoned: current.abandoned } : {}),
        delayed
      });
    }
  }
  return result;
}

export function buildLearningCheckViewModel(
  result: LearningCheckResult,
  nextActionLabel: string,
  nextActionDetail: string
): LearningCheckViewModel {
  return {
    firstAttemptsCorrect: result.firstAttemptsCorrect,
    firstAttemptsTotal: result.firstAttemptsTotal,
    delayedAttemptsCorrect: result.delayedAttemptsCorrect,
    delayedAttemptsTotal: result.delayedAttemptsTotal,
    hasEnoughData: result.hasEnoughData,
    summary: result.summary,
    nextActionLabel,
    nextActionDetail
  };
}

import type { MeleExamForm, MeleExamItem } from "./mele_exam.js";

export type MeleExamSessionStatus = "not-started" | "running" | "paused" | "submitted";

export interface MeleExamSessionState {
  readonly form: MeleExamForm;
  readonly status: MeleExamSessionStatus;
  readonly answers: Readonly<Record<string, number>>;
  readonly markedForReview: readonly string[];
  readonly flagged: readonly string[];
  readonly remainingSeconds: number;
  readonly startedAt?: number;
  readonly predictedReadiness?: number;
}

export function createMeleExamSession(
  form: MeleExamForm,
  durationSeconds: number,
  predictedReadiness?: number
): MeleExamSessionState {
  return {
    form,
    status: "not-started",
    answers: {},
    markedForReview: [],
    flagged: [],
    remainingSeconds: durationSeconds,
    ...(predictedReadiness !== undefined ? { predictedReadiness } : {})
  };
}

export function startMeleExam(
  session: MeleExamSessionState,
  now = Date.now(),
  predictedReadiness?: number
): MeleExamSessionState {
  if (session.status !== "not-started") return session;
  const nextPredicted = predictedReadiness !== undefined ? predictedReadiness : session.predictedReadiness;
  return {
    ...session,
    status: "running",
    startedAt: now,
    ...(nextPredicted !== undefined ? { predictedReadiness: nextPredicted } : {})
  };
}

export function answerMeleExamItem(session: MeleExamSessionState, itemId: string, choiceIndex: number): MeleExamSessionState {
  if (session.status !== "running") return session;
  return { ...session, answers: { ...session.answers, [itemId]: choiceIndex } };
}

export function toggleMarkForReview(session: MeleExamSessionState, itemId: string): MeleExamSessionState {
  if (session.status !== "running") return session;
  const set = new Set(session.markedForReview);
  if (set.has(itemId)) set.delete(itemId); else set.add(itemId);
  return { ...session, markedForReview: [...set] };
}

export function toggleFlag(session: MeleExamSessionState, itemId: string): MeleExamSessionState {
  if (session.status !== "running") return session;
  const set = new Set(session.flagged);
  if (set.has(itemId)) set.delete(itemId); else set.add(itemId);
  return { ...session, flagged: [...set] };
}

export function pauseMeleExam(session: MeleExamSessionState): MeleExamSessionState {
  if (session.status !== "running") return session;
  return { ...session, status: "paused" };
}

export function resumeMeleExam(session: MeleExamSessionState): MeleExamSessionState {
  if (session.status !== "paused") return session;
  return { ...session, status: "running" };
}

export function tickMeleExam(session: MeleExamSessionState, seconds: number): MeleExamSessionState {
  if (session.status !== "running") return session;
  const remaining = Math.max(0, session.remainingSeconds - seconds);
  const status = remaining === 0 ? "submitted" : session.status;
  return { ...session, remainingSeconds: remaining, status };
}

export function submitMeleExam(session: MeleExamSessionState): MeleExamSessionState {
  if (session.status === "submitted") return session;
  return { ...session, status: "submitted" };
}
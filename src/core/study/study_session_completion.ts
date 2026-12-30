import {
  completeStudyActivity,
  finishStudySession,
  getCurrentStudyActivity
} from "./study_session.js";
import { countConsecutiveSkips, FLOW_SKIP_STREAK_LIMIT } from "./flow_state.js";
import type {
  StudyActivityOutcomeStatus,
  StudySessionState,
  StudyTransitionResult
} from "./study_session.js";

export interface StudySessionCompletionServices {
  readonly getState: () => StudySessionState | null;
  readonly setState: (state: StudySessionState) => void;
  readonly setCurrentActivity: (activity: null) => void;
  readonly cancelMcq: () => void;
  readonly stopTimer: () => void;
  readonly clearProblemSessions: (state: StudySessionState) => void;
  readonly persist: () => void;
  readonly renderSummary: () => void;
  readonly renderNextActivity: () => unknown;
  readonly now: () => number;
}

/** Apply one activity outcome and coordinate the canonical Study lifecycle effects. */
export function completeStudyActivityLifecycle(
  status: StudyActivityOutcomeStatus,
  details: Record<string, unknown>,
  activityId: string | undefined,
  services: StudySessionCompletionServices
): StudyTransitionResult {
  const state = services.getState();
  if (!state) return { success: false, reason: "activity_mismatch" };
  const current = getCurrentStudyActivity(state);
  if (!current || current.activityId !== activityId) {
    return { success: false, reason: "activity_mismatch", state };
  }
  if (current.type === "mcq") services.cancelMcq();

  const outcomeDetails = status === "skipped" &&
    state.currentActivityState !== null &&
    state.currentActivityState !== undefined
    ? { ...details, partialState: state.currentActivityState }
    : details;
  const transition = completeStudyActivity(state, {
    ...outcomeDetails,
    activityId: current.activityId,
    type: current.type,
    status
  });
  if (!transition.success) return transition;

  let finalState = transition.state;
  let finalResult: StudyTransitionResult = transition;
  if (status === "skipped" && finalState.status === "active" &&
      countConsecutiveSkips(finalState.outcomes) >= FLOW_SKIP_STREAK_LIMIT) {
    const ended = finishStudySession(finalState, services.now(), "skip-limit");
    if (ended.success) {
      finalState = ended.state;
      finalResult = ended;
    }
  }

  services.setState(finalState);
  services.setCurrentActivity(null);
  if (finalState.status === "ended") {
    services.stopTimer();
    if (finalState.endReason === "completed") services.clearProblemSessions(finalState);
    services.persist();
    services.renderSummary();
  } else {
    services.persist();
    void services.renderNextActivity();
  }
  return finalResult;
}

/** End the active Study session without discarding its resumable problem evidence. */
export function finishStudySessionEarly(
  services: StudySessionCompletionServices
): StudyTransitionResult {
  const state = services.getState();
  if (!state) return { success: false, reason: "session_unavailable" };
  services.stopTimer();
  if (getCurrentStudyActivity(state)?.type === "mcq") services.cancelMcq();
  const transition = finishStudySession(state);
  if (!transition.success) return transition;

  services.setState(transition.state);
  services.setCurrentActivity(null);
  services.persist();
  services.renderSummary();
  return transition;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Preserve a submitted exam outcome before ending an expired Test session. */
export function expireStudyTestSession(
  services: StudySessionCompletionServices
): StudyTransitionResult | null {
  const state = services.getState();
  if (!state || state.status !== "active" || !state.testDeadlineAt) return null;

  services.stopTimer();
  const current = getCurrentStudyActivity(state);
  let workingState = state;
  if (current?.type === "mcq") {
    const activityState = isRecord(state.currentActivityState) ? state.currentActivityState : null;
    const snapshot = activityState?.activityId === current.activityId && isRecord(activityState.mcq)
      ? activityState.mcq
      : null;
    services.cancelMcq();
    if (snapshot?.mcqMode === "exam" && snapshot.phase === "summary" && snapshot.examSubmitted === true) {
      const completed = completeStudyActivity(workingState, {
        ...(isRecord(snapshot.result) ? snapshot.result : {}),
        activityId: current.activityId,
        type: current.type,
        status: "completed",
        submittedBeforeDeadline: true
      }, services.now());
      if (completed.success) {
        workingState = completed.state;
        services.setState(workingState);
      }
    }
  }

  if (workingState.status === "ended") {
    services.persist();
    services.renderSummary();
    return { success: true, state: workingState };
  }

  const transition = finishStudySession(workingState, services.now(), "test-timeout");
  if (!transition.success) return transition;
  services.setState(transition.state);
  services.persist();
  services.renderSummary();
  return transition;
}

import {
  completeStudyActivity,
  finishStudySession,
  getCurrentStudyActivity
} from "./study_session.js";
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
  readonly renderNextActivity: () => void | Promise<void>;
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

  services.setState(transition.state);
  services.setCurrentActivity(null);
  if (transition.state.status === "ended") {
    services.stopTimer();
    services.clearProblemSessions(transition.state);
  }
  services.persist();
  if (transition.state.status === "ended") services.renderSummary();
  else void services.renderNextActivity();
  return transition;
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

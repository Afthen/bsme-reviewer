import { completeStudyActivity, finishStudySession, getCurrentStudyActivity } from "@core/study/study_session.js";
/** Apply one activity outcome and coordinate the canonical Study lifecycle effects. */
export function completeStudyActivityLifecycle(status, details, activityId, services) {
    const state = services.getState();
    if (!state)
        return { success: false, reason: "activity_mismatch" };
    const current = getCurrentStudyActivity(state);
    if (!current || current.activityId !== activityId) {
        return { success: false, reason: "activity_mismatch", state };
    }
    if (current.type === "mcq")
        services.cancelMcq();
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
    if (!transition.success)
        return transition;
    services.setState(transition.state);
    services.setCurrentActivity(null);
    if (transition.state.status === "ended") {
        services.stopTimer();
        services.clearProblemSessions(transition.state);
    }
    services.persist();
    if (transition.state.status === "ended")
        services.renderSummary();
    else
        void services.renderNextActivity();
    return transition;
}
/** End the active Study session without discarding its resumable problem evidence. */
export function finishStudySessionEarly(services) {
    const state = services.getState();
    if (!state)
        return { success: false, reason: "session_unavailable" };
    services.stopTimer();
    if (getCurrentStudyActivity(state)?.type === "mcq")
        services.cancelMcq();
    const transition = finishStudySession(state);
    if (!transition.success)
        return transition;
    services.setState(transition.state);
    services.setCurrentActivity(null);
    services.persist();
    services.renderSummary();
    return transition;
}
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
/** Preserve a submitted exam outcome before ending an expired Test session. */
export function expireStudyTestSession(services) {
    const state = services.getState();
    if (!state || state.status !== "active" || !state.testDeadlineAt)
        return null;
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
    if (!transition.success)
        return transition;
    services.setState(transition.state);
    services.persist();
    services.renderSummary();
    return transition;
}

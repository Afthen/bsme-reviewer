/** Render a deterministic unit-conversion activity and checkpoint its learner evidence. */
export function renderUnitConversionStudyActivity(activity, services) {
    const root = services.getRoot();
    if (!root)
        throw new Error("The Study workspace is unavailable.");
    const exercise = services.generateExercise(activity.activityId);
    const savedSnapshot = services.getSnapshot(activity.activityId);
    const attempts = [...(savedSnapshot?.attempts ?? [])];
    services.renderView(root, exercise, {
        activityId: activity.activityId,
        initialSnapshot: savedSnapshot,
        onAttempt: attempt => {
            services.recordAttempt(attempt);
            attempts.push(attempt);
            services.checkpoint(activity.activityId, {
                ...(savedSnapshot ?? { answer: "", attemptCount: 0, completed: false }),
                attempts
            });
        },
        onSnapshot: snapshot => {
            services.checkpoint(activity.activityId, { ...snapshot, attempts });
        },
        onComplete: result => services.onComplete(activity, result, attempts.length)
    });
    services.setActivePanel("view-study");
    services.markPresented(activity.activityId);
}

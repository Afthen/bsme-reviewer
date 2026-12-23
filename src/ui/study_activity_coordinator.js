/** Route one canonical Study queue item to its single activity renderer. */
export async function coordinateStudyActivity(activity, services) {
    if (!activity) {
        services.renderSummary();
        return;
    }
    services.setCurrentActivity(activity);
    services.resetStudyView();
    services.renderSessionBar();
    switch (activity.type) {
        case "unit-conversion":
            await services.renderUnitConversion(activity);
            return;
        case "mcq":
            await services.renderMcq(activity);
            return;
        case "problem":
        case "equation-selection": {
            const prepared = await services.prepareProblem(activity);
            if (!prepared)
                return;
            services.setProblemContext(prepared.topic, prepared.problem);
            if (activity.type === "problem") {
                services.setActivePanel("view-problem");
                services.showProblem();
                services.markPresented(activity.activityId);
                return;
            }
            const root = services.getStudyRoot();
            if (!root)
                throw new Error("The Study activity view is unavailable.");
            const exercise = services.buildEquationSelectionExercise(prepared.problem);
            services.renderEquationSelectionView(root, exercise, {
                activityId: activity.activityId,
                initialSelectedEquationIds: prepared.selectedEquationIds,
                onSnapshot: selectedEquationIds => {
                    const checkpoint = services.checkpoint({
                        activityId: activity.activityId,
                        topicId: prepared.topic.id,
                        hasProblemSnapshot: true,
                        selectedEquationIds
                    });
                    if (checkpoint.success)
                        services.setState(checkpoint.state);
                    services.persist();
                },
                onAttempt: services.recordEquationSelectionAttempt,
                onComplete: () => services.createContinueButton(() => services.dispatchComplete(activity.activityId))
            });
            services.setActivePanel("view-study");
            services.markPresented(activity.activityId);
            return;
        }
        default: {
            const unsupported = activity.type;
            throw new Error(`Unsupported Study activity type: ${String(unsupported)}`);
        }
    }
}

/** Recover from preparation errors without charging stale work or consuming a queue slot. */
export async function renderStudyActivityWithRecovery(services) {
    const requestedActivityId = services.getCurrentActivityId();
    try {
        return await services.renderUnsafe();
    }
    catch (error) {
        if (requestedActivityId && services.isCurrentActiveActivity(requestedActivityId)) {
            const failure = services.recordPreparationFailure(requestedActivityId);
            if (failure.success) {
                services.setState(failure.state);
                services.persist();
            }
            const failures = services.getFailureCount(requestedActivityId);
            if (failures >= services.retryLimit) {
                const message = error instanceof Error ? error.message : "";
                services.renderActivityError(new Error((message || "The activity could not be loaded.") +
                    ` This activity failed to prepare ${failures} times. No question slot was consumed; end the session to preserve the remaining queue.`), null);
            }
            else {
                services.renderActivityError(error, undefined);
            }
        }
        return { success: false, reason: "activity_preparation_failed", error };
    }
}

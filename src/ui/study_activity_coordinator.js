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

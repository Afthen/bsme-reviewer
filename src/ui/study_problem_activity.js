function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function selectedEquationIds(checkpoint) {
    const value = checkpoint?.selectedEquationIds;
    return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
}
function matchingActivityCheckpoint(state, activityId) {
    const value = state.currentActivityState;
    return isRecord(value) && value.activityId === activityId ? value : null;
}
/** Restore or deterministically generate the problem payload for one queued Study activity. */
export async function prepareStudyProblemActivity(activity, services) {
    if (!activity.topicId)
        throw new Error("The selected Study activity has no topic.");
    const topics = await services.loadTopics([activity.topicId]);
    if (!services.isCurrentActiveActivity(activity.activityId))
        return null;
    const state = services.getState();
    if (!state || state.status !== "active")
        return null;
    const topic = topics[0];
    if (!topic)
        throw new Error("The selected topic is no longer available.");
    const checkpoint = matchingActivityCheckpoint(state, activity.activityId);
    const hasMatchingCheckpoint = checkpoint !== null;
    const savedEquationIds = selectedEquationIds(checkpoint);
    const storageKey = services.getStorageKey(activity);
    const hasPriorBundleActivity = Boolean(activity.bundleId) &&
        state.queue.slice(0, state.cursor).some(item => item.bundleId === activity.bundleId);
    const requiresBundleSnapshot = Boolean(activity.bundleId) &&
        (hasMatchingCheckpoint || hasPriorBundleActivity);
    let restored = services.restoreProblemSession(topic, activity.topicId, storageKey);
    if (!restored && hasMatchingCheckpoint && !activity.bundleId) {
        restored = services.restoreLegacyProblemSession(topic, activity.topicId);
        if (restored)
            services.saveProblemSession(restored.topic.id, restored.problem, storageKey);
    }
    if (requiresBundleSnapshot && !restored) {
        throw new Error("The linked scenario for this Study bundle could not be restored. The exercise was not regenerated.");
    }
    const generationSeed = [
        state.plan.seed,
        activity.round,
        activity.recipeIndex,
        activity.topicId,
        activity.type
    ].join(":");
    const artifact = restored
        ? null
        : activity.type === "problem"
            ? services.generateStructuredProblem(topic, generationSeed) ?? services.generateProblem(topic, generationSeed)
            : activity.type === "equation-selection"
                ? services.generateEquationProblem(topic, generationSeed)
                : null;
    let resolvedTopic;
    let problem;
    if (restored) {
        resolvedTopic = restored.topic;
        problem = restored.problem;
    }
    else {
        if (!artifact) {
            throw new Error("The unified assessment engine could not generate a validated problem for this Study activity.");
        }
        resolvedTopic = artifact.topic;
        problem = artifact.problem;
        services.saveProblemSession(resolvedTopic.id, problem, storageKey);
    }
    const transition = services.checkpoint({
        activityId: activity.activityId,
        topicId: resolvedTopic.id,
        hasProblemSnapshot: true,
        selectedEquationIds: hasMatchingCheckpoint ? savedEquationIds : []
    });
    if (transition.success)
        services.setState(transition.state);
    services.persist();
    return {
        topic: resolvedTopic,
        problem,
        selectedEquationIds: hasMatchingCheckpoint ? savedEquationIds : []
    };
}
/** Keep the next-activity action gated by completion of every visible solution step. */
export function updateStudyProblemContinueButton(services) {
    if (!services.isStudyProblem())
        return;
    const button = services.getButton();
    const problem = services.getProblem();
    if (!button || !problem)
        return;
    const visibleSteps = problem.solution.filter(step => !step.isFaded);
    const complete = visibleSteps.length > 0 && visibleSteps.every(step => step.isAnswered);
    button.textContent = "Continue to next activity";
    button.disabled = !complete;
    button.title = complete
        ? "Continue your Study session"
        : "Complete the visible solution steps, or use Skip";
}
/** Render the canonical problem view and preserve the Study queue's activity identity. */
export function renderCurrentProblemView(services) {
    const topic = services.getTopic();
    const problem = services.getProblem();
    if (!topic || !problem)
        return;
    const nextButton = services.getNextButton();
    const activity = services.getActivity();
    if (nextButton && activity?.type === "problem") {
        nextButton.dataset.studyActivityId = activity.activityId;
    }
    const question = problem.assessmentQuestion;
    const problemRoot = services.getProblemRoot();
    const renderProblem = () => services.renderProblem(problem, problem.solverRelations || topic.solverRelations || [], topic.id, problem.equations || topic.equations || [], topic.applicationReference ?? null);
    if (problemRoot &&
        isRecord(question) &&
        question.kind === "structured-multi-step") {
        // Mount canonical problem context (including its spatial view) before the
        // structured assessment replaces the statement and response flow.
        renderProblem();
        services.renderStructuredAssessment(problemRoot, question);
    }
    else {
        renderProblem();
    }
    services.renderTopicBadge(topic);
}

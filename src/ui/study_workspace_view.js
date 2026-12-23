/** Render the Study launcher or route an interrupted/finished session to its canonical view. */
export function renderStudyHomeView(services) {
    const { root, studyState } = services;
    if (!root)
        return;
    if (studyState?.status === "paused") {
        services.onRestore();
        return;
    }
    if (studyState?.status === "ended") {
        services.onRenderSummary();
        return;
    }
    root.classList.remove("study-summary", "study-activity-error", "study-launcher", "equation-selection-activity", "unit-conversion-activity");
    services.renderLauncher(root, {
        topicCount: services.topicCount,
        mcqBankCount: services.mcqBankCount,
        mcqQuestionCountMax: services.mcqQuestionCountMax,
        selectedActivityTypes: [...services.selectedActivityTypes],
        launchMode: services.launchMode,
        sessionSettings: services.sessionSettings,
        onLaunchModeChange: services.onLaunchModeChange,
        onSessionSettingsChange: services.onSessionSettingsChange,
        onStart: services.onStart,
        onOpenCurriculum: services.onOpenCurriculum
    });
    if (services.sessionBar) {
        services.sessionBar.hidden = true;
        services.sessionBar.replaceChildren();
    }
    services.setSidebarNavSelection("study");
    services.setActivePanel("view-study");
}
/** Activate the unified Study workspace and restore its current learner context. */
export function applyStudyWorkspaceMode(services) {
    services.setAppMode("study");
    services.carousel?.classList.remove("active");
    services.activitySelector?.removeAttribute("hidden");
    services.sidebarScopeToggleBar?.remove();
    if (services.sidebarTitle)
        services.sidebarTitle.textContent = "Topics & Mastery";
    services.setSidebarNavSelection("study");
    if (services.hasActiveStudyActivity && services.activePanel) {
        services.setActivePanel(services.activePanel);
        services.renderSessionBar();
    }
    else {
        services.renderStudyHome();
    }
    services.refreshCurriculumSelector();
}

function studyActivityErrorMessage(error) {
    if (error instanceof Error && error.message)
        return error.message;
    if (typeof error === "object" && error !== null && "message" in error) {
        const message = error.message;
        if (typeof message === "string" && message)
            return message;
    }
    return "An unexpected error occurred while preparing this activity.";
}
/** Render a recoverable preparation failure without losing the session controls. */
export function renderStudyActivityErrorView(services) {
    const { root } = services;
    if (!root)
        return;
    const document = root.ownerDocument;
    root.replaceChildren();
    root.classList.remove("study-launcher", "equation-selection-activity", "unit-conversion-activity", "study-summary");
    root.classList.add("study-activity-error");
    const title = document.createElement("h2");
    title.textContent = "This activity could not be prepared";
    const message = document.createElement("p");
    message.textContent = studyActivityErrorMessage(services.error);
    const actions = document.createElement("div");
    actions.className = "study-activity-error-actions";
    if (services.retry) {
        const retryButton = document.createElement("button");
        retryButton.type = "button";
        retryButton.className = "btn";
        retryButton.textContent = "Retry activity";
        retryButton.addEventListener("click", () => { void services.retry?.(); });
        actions.appendChild(retryButton);
    }
    root.append(title, message, actions);
    services.onRendered();
    services.setActivePanel("view-study");
    services.renderSessionBar();
}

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

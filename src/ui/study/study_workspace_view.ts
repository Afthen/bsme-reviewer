import type { StudyActivityType, StudyLaunchMode } from "@core/study/study_types.js";
import type { StudySessionSettings, StudySupportSettings } from "@core/study/study_preferences.js";
import type { StudySessionState } from "@core/study/study_session.js";
import type { LearnerFlowState } from "@core/study/flow_state.js";
import type { StudyLauncherOptions, StudyLauncherProgress, StudyLauncherScreenMode, StudyLauncherTestMasteryTopic, StudyLauncherTopicMastery } from "./study_launcher_view.js";

export interface StudyHomeViewServices {
  readonly root: HTMLElement | null;
  readonly sessionBar: HTMLElement | null;
  readonly studyState: StudySessionState | null;
  readonly topicCount: number;
  readonly mcqBankCount: number;
  readonly mcqQuestionCountMax: number;
  readonly selectedActivityTypes: readonly StudyActivityType[];
  readonly launchMode: StudyLaunchMode;
  readonly sessionSettings: StudySessionSettings;
  readonly supportSettings?: StudySupportSettings;
  readonly topicMastery?: readonly StudyLauncherTopicMastery[];
  readonly progress?: StudyLauncherProgress;
  readonly weakSpots?: readonly string[];
  readonly flowState?: LearnerFlowState;
  readonly onRestore: () => void;
  readonly onRenderSummary: () => void;
  readonly onLaunchModeChange: (mode: StudyLaunchMode) => void;
  readonly onSessionSettingsChange: (patch: Partial<StudySessionSettings>) => void;
  readonly onSupportSettingsChange?: (patch: Partial<StudySupportSettings>) => void;
  readonly onStart: NonNullable<StudyLauncherOptions["onStart"]>;
  readonly onOpenLesson?: () => void;
  readonly onOpenActivities: () => void;
  readonly onOpenTopics: () => void;
  readonly onOpenReviewLater?: () => void;
  readonly onOpenLearningCheck?: () => void;
  readonly onOpenMastery?: () => void;
  readonly onOpenAtlas?: () => void;
  readonly onOpenMockExam?: () => void;
  readonly screenMode?: StudyLauncherScreenMode;
  readonly onSelectMode?: (mode: "study" | "review" | "test") => void;
  readonly testMastery?: readonly StudyLauncherTestMasteryTopic[];
  readonly sidebarSelection?: "home" | "study" | "review" | "test";
  readonly renderLauncher: (root: HTMLElement, options: StudyLauncherOptions) => void;
  readonly setSidebarNavSelection: (selection: string) => void;
  readonly setActivePanel: (panel: string) => void;
}

/** Render the Study launcher or route an interrupted/finished session to its canonical view. */
export function renderStudyHomeView(services: StudyHomeViewServices): void {
  const { root, studyState } = services;
  if (!root) return;
  if (studyState?.status === "paused") {
    services.onRestore();
    return;
  }
  if (studyState?.status === "ended") {
    services.onRenderSummary();
    return;
  }

  root.classList.remove(
    "study-summary",
    "study-activity-error",
    "study-launcher",
    "study-lesson",
    "learning-check",
    "learning-check-screen",
    "equation-selection-activity",
    "unit-conversion-activity"
  );
  services.renderLauncher(root, {
    topicCount: services.topicCount,
    mcqBankCount: services.mcqBankCount,
    mcqQuestionCountMax: services.mcqQuestionCountMax,
    selectedActivityTypes: [...services.selectedActivityTypes],
    launchMode: services.launchMode,
    sessionSettings: services.sessionSettings,
    ...(services.supportSettings ? { supportSettings: services.supportSettings } : {}),
    ...(services.topicMastery ? { topicMastery: services.topicMastery } : {}),
    ...(services.progress ? { progress: services.progress } : {}),
    ...(services.weakSpots ? { weakSpots: services.weakSpots } : {}),
    ...(services.flowState ? { flowState: services.flowState } : {}),
    onLaunchModeChange: services.onLaunchModeChange,
    onSessionSettingsChange: services.onSessionSettingsChange,
    ...(services.onSupportSettingsChange ? { onSupportSettingsChange: services.onSupportSettingsChange } : {}),
    onStart: services.onStart,
    ...(services.onOpenLesson ? { onOpenLesson: services.onOpenLesson } : {}),
    onOpenActivities: services.onOpenActivities,
    onOpenTopics: services.onOpenTopics,
    ...(services.onOpenReviewLater ? { onOpenReviewLater: services.onOpenReviewLater } : {}),
    ...(services.onOpenLearningCheck ? { onOpenLearningCheck: services.onOpenLearningCheck } : {}),
    ...(services.onOpenMastery ? { onOpenMastery: services.onOpenMastery } : {}),
    ...(services.onOpenAtlas ? { onOpenAtlas: services.onOpenAtlas } : {}),
    ...(services.onOpenMockExam ? { onOpenMockExam: services.onOpenMockExam } : {}),
    ...(services.screenMode ? { screenMode: services.screenMode } : {}),
    ...(services.onSelectMode ? { onSelectMode: services.onSelectMode } : {}),
    ...(services.testMastery ? { testMastery: services.testMastery } : {})
  });
  if (services.sessionBar) {
    services.sessionBar.hidden = true;
    services.sessionBar.replaceChildren();
  }
  services.setSidebarNavSelection(services.sidebarSelection ?? "study");
  services.setActivePanel("view-study");
}

export interface ApplyStudyWorkspaceModeServices {
  readonly carousel: HTMLElement | null;
  readonly activitySelector: HTMLElement | null;
  readonly sidebarScopeToggleBar: HTMLElement | null;
  readonly sidebarTitle: HTMLElement | null;
  readonly hasActiveStudyActivity: boolean;
  readonly activePanel: string | null;
  readonly setAppMode: (mode: "study") => void;
  readonly setSidebarNavSelection: (selection: string) => void;
  readonly setActivePanel: (panel: string) => void;
  readonly renderSessionBar: () => void;
  readonly renderStudyHome: () => void;
  readonly refreshCurriculumSelector: () => void;
}

/** Activate the unified Study workspace and restore its current learner context. */
export function applyStudyWorkspaceMode(services: ApplyStudyWorkspaceModeServices): void {
  services.setAppMode("study");
  services.carousel?.classList.remove("active");
  services.activitySelector?.removeAttribute("hidden");
  services.sidebarScopeToggleBar?.remove();
  if (services.sidebarTitle) services.sidebarTitle.textContent = "Topics & Mastery";
  services.setSidebarNavSelection("study");

  if (services.hasActiveStudyActivity && services.activePanel) {
    services.setActivePanel(services.activePanel);
    services.renderSessionBar();
  } else {
    services.renderStudyHome();
  }
  services.refreshCurriculumSelector();
}

export interface StudyActivityErrorViewServices {
  readonly root: HTMLElement | null;
  readonly error: unknown;
  readonly retry: (() => unknown) | null;
  readonly onRendered: () => void;
  readonly setActivePanel: (panel: string) => void;
  readonly renderSessionBar: () => void;
}

function studyActivityErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = error.message;
    if (typeof message === "string" && message) return message;
  }
  return "An unexpected error occurred while preparing this activity.";
}

/** Render a recoverable preparation failure without losing the session controls. */
export function renderStudyActivityErrorView(services: StudyActivityErrorViewServices): void {
  const { root } = services;
  if (!root) return;
  const document = root.ownerDocument;
  root.replaceChildren();
  root.classList.remove(
    "study-launcher",
    "equation-selection-activity",
    "unit-conversion-activity",
    "study-summary"
  );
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

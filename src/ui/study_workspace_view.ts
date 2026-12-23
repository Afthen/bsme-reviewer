import type { StudyActivityType, StudyLaunchMode } from "../core/study_types.js";
import type { StudySessionSettings } from "../core/study_preferences.js";
import type { StudySessionState } from "../core/study_session.js";
import type { StudyLauncherOptions } from "./study_launcher_view.js";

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
  readonly onRestore: () => void;
  readonly onRenderSummary: () => void;
  readonly onLaunchModeChange: (mode: StudyLaunchMode) => void;
  readonly onSessionSettingsChange: (patch: Partial<StudySessionSettings>) => void;
  readonly onStart: NonNullable<StudyLauncherOptions["onStart"]>;
  readonly onOpenCurriculum: () => void;
  readonly renderLauncher: (root: HTMLElement, options: StudyLauncherOptions) => void;
  readonly setSidebarNavSelection: (selection: "study") => void;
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

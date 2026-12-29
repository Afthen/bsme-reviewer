import {
  createStudyPlan,
  materializeStudyQueue,
  createStudySessionState
} from "@core/study/study_session.js";
import { buildStudyActivityRecipe } from "@core/study/study_activity_recipe.js";
import type { StudySessionState } from "@core/study/study_session.js";
import type { StudyActivityType, StudyLaunchMode, StudyMcqQuestionRef } from "@core/study/study_types.js";
import type { McqSet } from "@mcq/mcq_types.js";

export interface StudySessionLaunchInput {
  readonly activityTypes: readonly StudyActivityType[];
  readonly selectedActivityTypes: readonly StudyActivityType[];
  readonly topicIds: readonly string[];
  readonly selectedMcqIds: readonly string[];
  readonly launchMode: StudyLaunchMode;
  readonly questionQuota: number;
  readonly testTimerSeconds: number;
}

export type StudySessionLaunchResult =
  | { readonly success: true; readonly state: StudySessionState }
  | { readonly success: false; readonly reason: "session_already_active" | "session_start_failed"; readonly error?: unknown };

export interface StudySessionLauncherServices {
  readonly getState: () => StudySessionState | null;
  readonly isPending: () => boolean;
  readonly setPending: (pending: boolean) => void;
  readonly clearArchivedProblemSessions: () => void;
  readonly getSelectedMcqSets: (ids: readonly string[]) => Promise<McqSet[]>;
  readonly selectMcqQuestions: (
    banks: readonly McqSet[],
    count: number,
    seed: string
  ) => StudyMcqQuestionRef[];
  readonly setState: (state: StudySessionState) => void;
  readonly setCurrentActivity: (activity: null) => void;
  readonly persist: () => void;
  readonly startTimer: () => void;
  readonly renderCurrentActivity: () => Promise<void>;
  readonly renderActivityError: (error: unknown, retry: () => void) => void;
  readonly now: () => number;
  readonly random: () => number;
}

/** Build and persist one canonical Study session before presenting its first queued activity. */
export async function launchStudySession(
  input: StudySessionLaunchInput,
  services: StudySessionLauncherServices
): Promise<StudySessionLaunchResult> {
  const state = services.getState();
  if (
    services.isPending() ||
    state?.status === "active" ||
    state?.status === "paused"
  ) {
    return { success: false, reason: "session_already_active" };
  }

  services.clearArchivedProblemSessions();
  services.setPending(true);
  const launchSnapshot = {
    activityTypes: [...input.activityTypes],
    selectedActivityTypes: [...input.selectedActivityTypes],
    topicIds: [...input.topicIds],
    selectedMcqIds: [...input.selectedMcqIds],
    launchMode: input.launchMode,
    questionQuota: Math.max(1, Math.min(10000, Math.trunc(Number(input.questionQuota) || 1))),
    testTimerSeconds: input.testTimerSeconds
  };
  const sessionSeed = `study-seed-${Math.floor(services.random() * 0x100000000).toString(36)}`;
  const sessionId = `study-${services.now().toString(36)}-${sessionSeed.slice(-8)}`;

  try {
    const selectedBanks = launchSnapshot.activityTypes.includes("mcq")
      ? await services.getSelectedMcqSets(launchSnapshot.selectedMcqIds)
      : [];
    const eligibleMcqBanks = selectedBanks.filter(
      bank => Array.isArray(bank.questions) && bank.questions.length > 0
    );
    const recipe = buildStudyActivityRecipe(launchSnapshot.activityTypes, {
      mcqBlockSize: 1,
      topicIds: launchSnapshot.topicIds,
      mcqBankIds: eligibleMcqBanks.map(bank => bank.id)
    });
    const availableMcqCount = eligibleMcqBanks.reduce(
      (sum, bank) => sum + bank.questions.length,
      0
    );
    const mcqQuestions = availableMcqCount > 0
      ? services.selectMcqQuestions(eligibleMcqBanks, availableMcqCount, sessionSeed)
      : [];
    const plan = createStudyPlan({
      sessionId,
      topicIds: launchSnapshot.topicIds,
      mcqBankIds: launchSnapshot.selectedMcqIds,
      recipe,
      questionQuota: launchSnapshot.questionQuota,
      selectedActivityTypes: launchSnapshot.selectedActivityTypes,
      eligibleActivityTypes: launchSnapshot.activityTypes,
      mcqQuestions,
      testTimeLimitSeconds: launchSnapshot.launchMode === "test"
        ? launchSnapshot.testTimerSeconds
        : 0,
      launchMode: launchSnapshot.launchMode,
      seed: sessionSeed
    });
    const queue = materializeStudyQueue(plan);
    const nextState = createStudySessionState(plan, queue);
    services.setState(nextState);
    services.setCurrentActivity(null);
    services.persist();
    services.startTimer();
    await services.renderCurrentActivity();
    return { success: true, state: services.getState() ?? nextState };
  } catch (error) {
    services.renderActivityError(error, services.renderCurrentActivity);
    return { success: false, reason: "session_start_failed", error };
  } finally {
    services.setPending(false);
  }
}

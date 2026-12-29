import type { EquationSelectionExercise } from "../../core/problem/problem_types.js";
import type {
  StudyQueueItem,
  StudyTransitionResult
} from "../../core/study/study_session.js";
import type { StudyProblemActivityResult } from "./study_problem_activity.js";

export interface StudyEquationSelectionAttempt {
  readonly masteryId: string;
  readonly success: boolean;
  readonly eventId: string;
  readonly diagnostic?: { readonly code?: string; readonly [key: string]: unknown } | null;
}

export interface StudyEquationSelectionOptions {
  readonly activityId: string;
  readonly initialSelectedEquationIds: readonly string[];
  readonly onSnapshot: (selectedEquationIds: string[]) => void;
  readonly onAttempt: (attempt: StudyEquationSelectionAttempt) => void;
  readonly onComplete: () => void;
}

export interface StudyActivityCoordinatorServices<Topic extends { readonly id: string }, Problem> {
  readonly setCurrentActivity: (activity: StudyQueueItem) => void;
  readonly renderSummary: () => void;
  readonly resetStudyView: () => void;
  readonly renderSessionBar: () => void;
  readonly renderUnitConversion: (activity: StudyQueueItem) => void | Promise<void>;
  readonly renderMcq: (activity: StudyQueueItem) => void | Promise<void>;
  readonly prepareProblem: (
    activity: StudyQueueItem
  ) => Promise<StudyProblemActivityResult<Topic, Problem> | null>;
  readonly setProblemContext: (topic: Topic, problem: Problem) => void;
  readonly showProblem: () => void;
  readonly markPresented: (activityId: string) => void;
  readonly buildEquationSelectionExercise: (problem: Problem) => EquationSelectionExercise;
  readonly getStudyRoot: () => HTMLElement | null;
  readonly renderEquationSelectionView: (
    root: HTMLElement,
    exercise: EquationSelectionExercise,
    options: StudyEquationSelectionOptions
  ) => void;
  readonly checkpoint: (snapshot: Record<string, unknown>) => StudyTransitionResult;
  readonly setState: (state: NonNullable<StudyTransitionResult["state"]>) => void;
  readonly persist: () => void;
  readonly recordEquationSelectionAttempt: (attempt: StudyEquationSelectionAttempt) => void;
  readonly createContinueButton: (onClick: () => void) => void;
  readonly dispatchComplete: (activityId: string) => void;
  readonly setActivePanel: (panel: "view-study" | "view-problem") => void;
}

/** Route one canonical Study queue item to its single activity renderer. */
export async function coordinateStudyActivity<
  Topic extends { readonly id: string },
  Problem
>(
  activity: StudyQueueItem | null,
  services: StudyActivityCoordinatorServices<Topic, Problem>
): Promise<void> {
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
      if (!prepared) return;
      services.setProblemContext(prepared.topic, prepared.problem);

      if (activity.type === "problem") {
        services.setActivePanel("view-problem");
        services.showProblem();
        services.markPresented(activity.activityId);
        return;
      }

      const root = services.getStudyRoot();
      if (!root) throw new Error("The Study activity view is unavailable.");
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
          if (checkpoint.success) services.setState(checkpoint.state);
          services.persist();
        },
        onAttempt: services.recordEquationSelectionAttempt,
        onComplete: () => services.createContinueButton(
          () => services.dispatchComplete(activity.activityId)
        )
      });
      services.setActivePanel("view-study");
      services.markPresented(activity.activityId);
      return;
    }
    default: {
      const unsupported: never = activity.type;
      throw new Error(`Unsupported Study activity type: ${String(unsupported)}`);
    }
  }
}

export interface StudyActivityRecoveryServices {
  readonly getCurrentActivityId: () => string | null;
  readonly isCurrentActiveActivity: (activityId: string) => boolean;
  readonly recordPreparationFailure: (activityId: string) => StudyTransitionResult;
  readonly getFailureCount: (activityId: string) => number;
  readonly setState: (state: NonNullable<StudyTransitionResult["state"]>) => void;
  readonly persist: () => void;
  readonly renderActivityError: (error: unknown, retry: (() => void) | null | undefined) => void;
  readonly renderUnsafe: () => Promise<unknown>;
  readonly retryLimit: number;
}

/** Recover from preparation errors without charging stale work or consuming a queue slot. */
export async function renderStudyActivityWithRecovery(
  services: StudyActivityRecoveryServices
): Promise<unknown> {
  const requestedActivityId = services.getCurrentActivityId();
  try {
    return await services.renderUnsafe();
  } catch (error) {
    if (requestedActivityId && services.isCurrentActiveActivity(requestedActivityId)) {
      const failure = services.recordPreparationFailure(requestedActivityId);
      if (failure.success) {
        services.setState(failure.state);
        services.persist();
      }
      const failures = services.getFailureCount(requestedActivityId);
      if (failures >= services.retryLimit) {
        const message = error instanceof Error ? error.message : "";
        services.renderActivityError(new Error(
          (message || "The activity could not be loaded.") +
          ` This activity failed to prepare ${failures} times. No question slot was consumed; end the session to preserve the remaining queue.`
        ), null);
      } else {
        services.renderActivityError(error, undefined);
      }
    }
    return { success: false, reason: "activity_preparation_failed", error };
  }
}

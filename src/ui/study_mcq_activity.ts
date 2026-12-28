import type { McqSet } from "../mcq/mcq_types.js";
import type { StudyQueueItem } from "../core/study_session.js";

export interface McqStudyCompletionResult {
  readonly status?: string;
  readonly [key: string]: unknown;
}

export interface StudyMcqActivityServices {
  readonly getBankIds: () => readonly string[];
  readonly isCurrentActiveActivity: (activityId: string) => boolean;
  readonly getSelectedMcqSets: (ids: readonly string[]) => Promise<McqSet[]>;
  readonly getSnapshot: (activityId: string) => unknown | null;
  readonly setActivePanel: (panel: "view-mcq") => void;
  readonly complete: (
    activityId: string,
    status: "completed" | "skipped",
    details: McqStudyCompletionResult
  ) => void;
  readonly markPresented: (activityId: string) => boolean;
  readonly restoreActivity: (
    banks: McqSet[],
    snapshot: unknown,
    onComplete: (result: McqStudyCompletionResult) => void,
    activityId: string
  ) => void;
  readonly startActivity: (
    banks: McqSet[],
    activity: StudyQueueItem,
    onComplete: (result: McqStudyCompletionResult) => void,
    savedMode?: string | null
  ) => boolean;
  readonly clearCheckpoint: () => void;
  readonly renderError: (error: unknown, retry: () => void) => void;
}

function savedMcqMode(snapshot: unknown): string | null {
  if (typeof snapshot !== "object" || snapshot === null || !("mcqMode" in snapshot)) return null;
  return typeof snapshot.mcqMode === "string" ? snapshot.mcqMode : null;
}

/** Restore or start the one-question MCQ activity represented by the canonical Study queue. */
export async function renderMcqStudyActivity(
  activity: StudyQueueItem,
  services: StudyMcqActivityServices
): Promise<void> {
  const banks = (await services.getSelectedMcqSets(services.getBankIds())).filter(
    bank => Array.isArray(bank.questions) && bank.questions.length > 0
  );
  if (!services.isCurrentActiveActivity(activity.activityId)) return;

  const selectedBank = banks.find(bank => bank.id === activity.bankId);
  const selectedQuestion = selectedBank?.questions.find(
    question => String(question.id) === activity.questionId
  );
  if (!selectedBank || !selectedQuestion) {
    throw new Error("The selected MCQ question is no longer available in its bank.");
  }
  const activityBanks: McqSet[] = [{ ...selectedBank, questions: [selectedQuestion] }];
  services.setActivePanel("view-mcq");

  const onComplete = (result: McqStudyCompletionResult): void => {
    services.complete(
      activity.activityId,
      result.status === "skipped" ? "skipped" : "completed",
      result
    );
  };
  const savedSnapshot = services.getSnapshot(activity.activityId);
  if (savedSnapshot) {
    services.markPresented(activity.activityId);
    try {
      services.restoreActivity(activityBanks, savedSnapshot, onComplete, activity.activityId);
    } catch (error) {
      services.renderError(error, () => {
        services.clearCheckpoint();
        const started = services.startActivity(
          activityBanks,
          activity,
          onComplete,
          savedMcqMode(savedSnapshot)
        );
        if (started) services.markPresented(activity.activityId);
      });
    }
    return;
  }

  const started = services.startActivity(activityBanks, activity, onComplete);
  if (started) services.markPresented(activity.activityId);
  else throw new Error("The selected MCQ question could not be started.");
}

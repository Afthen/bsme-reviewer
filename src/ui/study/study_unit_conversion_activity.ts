import type { StudyQueueItem } from "../../core/study/study_session.js";
import type { UnitConversionExercise } from "../../core/physics/unit_conversion_activity.js";
import type {
  UnitConversionAttempt,
  UnitConversionCompletion,
  UnitConversionSnapshot,
  UnitConversionViewOptions
} from "../unit/unit_conversion_view.js";

export type UnitConversionCheckpoint = UnitConversionSnapshot & {
  readonly attempts?: readonly UnitConversionAttempt[];
};

export interface StudyUnitConversionServices {
  readonly getRoot: () => HTMLElement | null;
  readonly generateExercise: (activityId: string) => UnitConversionExercise;
  readonly getSnapshot: (activityId: string) => UnitConversionCheckpoint | null;
  readonly recordAttempt: (attempt: UnitConversionAttempt) => void;
  readonly checkpoint: (activityId: string, snapshot: UnitConversionCheckpoint) => void;
  readonly onComplete: (
    activity: StudyQueueItem,
    result: UnitConversionCompletion,
    attemptCount: number
  ) => void;
  readonly setActivePanel: (panel: "view-study") => void;
  readonly markPresented: (activityId: string) => boolean;
  readonly renderView: (
    root: HTMLElement,
    exercise: UnitConversionExercise,
    options: UnitConversionViewOptions
  ) => unknown;
}

/** Render a deterministic unit-conversion activity and checkpoint its learner evidence. */
export function renderUnitConversionStudyActivity(
  activity: StudyQueueItem,
  services: StudyUnitConversionServices
): void {
  const root = services.getRoot();
  if (!root) throw new Error("The Study workspace is unavailable.");
  const exercise = services.generateExercise(activity.activityId);
  const savedSnapshot = services.getSnapshot(activity.activityId);
  const attempts = [...(savedSnapshot?.attempts ?? [])];
  let latestSnapshot: UnitConversionSnapshot =
    savedSnapshot ?? { answer: "", attemptCount: 0, completed: false };

  services.renderView(root, exercise, {
    activityId: activity.activityId,
    initialSnapshot: savedSnapshot,
    onAttempt: attempt => {
      services.recordAttempt(attempt);
      attempts.push(attempt);
      services.checkpoint(activity.activityId, { ...latestSnapshot, attempts: [...attempts] });
    },
    onSnapshot: snapshot => {
      latestSnapshot = snapshot;
      services.checkpoint(activity.activityId, { ...latestSnapshot, attempts: [...attempts] });
    },
    onComplete: result => services.onComplete(activity, result, attempts.length)
  });
  services.setActivePanel("view-study");
  services.markPresented(activity.activityId);
}

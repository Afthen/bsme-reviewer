/** Canonical contracts shared by the Study planner and command boundary. */
export const STUDY_ACTIVITY_TYPES = Object.freeze([
  "problem",
  "mcq",
  "equation-selection",
  "unit-conversion"
] as const);

export type StudyActivityType = (typeof STUDY_ACTIVITY_TYPES)[number];

export function isStudyActivityType(value: unknown): value is StudyActivityType {
  return typeof value === "string" &&
    (STUDY_ACTIVITY_TYPES as readonly string[]).includes(value);
}

export interface StudyMcqQuestionRef {
  readonly bankId: string;
  readonly questionId: string;
}

export interface StudyRecipeEntry {
  readonly type: StudyActivityType;
  readonly topicId?: string;
  readonly bankId?: string;
  readonly blockSize?: number;
  readonly bundle?: string;
  readonly bundleRole?: string;
  readonly sequenceGroup?: string;
}

export interface NormalizedStudyRecipeEntry {
  readonly type: StudyActivityType;
  readonly topicId?: string;
  readonly bankId?: string;
  readonly blockSize: number | null;
  readonly bundle: string | null;
  readonly bundleRole: string | null;
  readonly sequenceGroup: string | null;
}

export type StudyLaunchMode = "study" | "test" | "quick";
export type StudyStrategy = "fixed" | "adaptive";

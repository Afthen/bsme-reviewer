import type { StudyActivityType } from "../../core/study/study_types.js";

export interface StudyActivityDefinition {
  readonly id: StudyActivityType;
  readonly title: string;
  readonly detail: string;
  readonly scope: "topics" | "banks" | "none";
}

/** Shared learner-facing activity language for selection and session preparation. */
export const STUDY_ACTIVITY_DEFINITIONS: readonly StudyActivityDefinition[] = Object.freeze([
  {
    id: "problem",
    title: "Problem solving",
    detail: "Solve a generated engineering problem using the selected curriculum topics.",
    scope: "topics"
  },
  {
    id: "mcq",
    title: "MCQ Review",
    detail: "Review questions from the selected question banks.",
    scope: "banks"
  },
  {
    id: "equation-selection",
    title: "Equation Identification",
    detail: "Choose governing equations and build a valid solution path.",
    scope: "topics"
  },
  {
    id: "unit-conversion",
    title: "Unit Conversion",
    detail: "Practice registered engineering units and conversions.",
    scope: "none"
  }
]);

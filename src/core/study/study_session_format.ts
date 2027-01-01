/**
 * Formats elapsed seconds as mm:ss or hh:mm:ss for the study-session timer.
 */
export function formatStudySessionTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remainder = safe % 60;
  return hours > 0
    ? [hours, minutes, remainder].map(value => String(value).padStart(2, "0")).join(":")
    : [minutes, remainder].map(value => String(value).padStart(2, "0")).join(":");
}

/**
 * Returns learner-facing session language from the canonical lifecycle reason.
 * An early exit is not successful completion, and timeout is not ordinary completion.
 */
export function getStudySessionSummaryHeading(
  launchMode: "study" | "test" | "quick",
  endReason: "completed" | "finished-early" | "test-timeout" | "skip-limit" | null
): string {
  const sessionLabel = launchMode === "test" ? "Test" : launchMode === "quick" ? "Quick" : "Study";
  if (endReason === "finished-early") return `${sessionLabel} session ended early`;
  if (endReason === "skip-limit") return `${sessionLabel} session ended after repeated skips`;
  if (endReason === "test-timeout") return "Test session ended — time expired";
  if (endReason === "completed") return `${sessionLabel} session complete`;
  return `${sessionLabel} session ended`;
}


/** Formats the immutable session plan without implying learner performance. */
export function formatStudySessionPlanSummary(
  activityLabels: readonly string[],
  plannedQuestions: number
): string {
  const activities = activityLabels.length > 0 ? activityLabels.join(", ") : "No activities recorded";
  return "Planned activities: " + activities + " · " + plannedQuestions + (plannedQuestions === 1 ? " question." : " questions.");
}

/** Explains why a session ended without conflating lifecycle state and outcomes. */
export function getStudySessionEndExplanation(
  endReason: "completed" | "finished-early" | "test-timeout" | "skip-limit" | null,
  launchMode: "study" | "test" | "quick"
): string {
  if (endReason === "completed") return "You reached the end of the planned session.";
  if (endReason === "finished-early") return "You ended this session before the planned queue was finished.";
  if (endReason === "skip-limit") return "You skipped several items in a row. Skipped items gave no mastery credit.";
  if (endReason === "test-timeout") return "The Test time limit expired. Unanswered work was not graded as incorrect.";
  return "The " + (launchMode === "test" ? "Test" : launchMode === "quick" ? "Quick" : "Study") + " session ended before its outcome was confirmed.";
}

import type { StudyActivityType } from "./study_types.js";

/** Converts typed activity IDs to learner-facing names in stable session order. */
export function getStudySessionActivityLabels(
  activityTypes: readonly StudyActivityType[]
): string[] {
  const labels: Readonly<Record<StudyActivityType, string>> = {
    problem: "Problem solving",
    mcq: "MCQ review",
    "equation-selection": "Equation identification",
    "unit-conversion": "Unit conversion"
  };
  return [...new Set(activityTypes)].map(type => labels[type]);
}

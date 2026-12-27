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
  launchMode: "study" | "test",
  endReason: "completed" | "finished-early" | "test-timeout" | null
): string {
  const sessionLabel = launchMode === "test" ? "Test" : "Study";
  if (endReason === "finished-early") return `${sessionLabel} session ended early`;
  if (endReason === "test-timeout") return "Test session ended — time expired";
  if (endReason === "completed") return `${sessionLabel} session complete`;
  return `${sessionLabel} session ended`;
}

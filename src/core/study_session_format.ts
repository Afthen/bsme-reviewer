/**
 * Formats a non-negative elapsed duration for the learner's study-session timer.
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

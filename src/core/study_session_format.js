/**
 * Formats elapsed seconds as mm:ss or hh:mm:ss for the study-session timer.
 */
export function formatStudySessionTime(seconds) {
    const safe = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const remainder = safe % 60;
    return hours > 0
        ? [hours, minutes, remainder].map(value => String(value).padStart(2, "0")).join(":")
        : [minutes, remainder].map(value => String(value).padStart(2, "0")).join(":");
}

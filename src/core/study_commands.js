export const STUDY_COMMANDS = Object.freeze([
  "activity-selection", "launch-mode", "settings", "start", "answer", "submit", "checkpoint",
  "complete", "skip", "finish", "restore", "timeout"
]);

function validPayload(command, payload) {
  if (command === "activity-selection") return payload && Array.isArray(payload.activityTypes) &&
    payload.activityTypes.every(type => typeof type === "string" && type.trim()) &&
    new Set(payload.activityTypes).size === payload.activityTypes.length;
  if (command === "launch-mode") return payload && ["study", "test"].includes(payload.mode);
  if (command === "settings") return payload && typeof payload === "object" &&
    Object.keys(payload).length > 0 &&
    Object.entries(payload).every(([key, value]) =>
      (key === "questionCount" && Number.isSafeInteger(value) && value >= 1 && value <= 10000) ||
      (key === "testTimerSeconds" && Number.isSafeInteger(value) && value >= 0 && value <= 359999)
    );
  if (command === "start") return payload && Array.isArray(payload.activityTypes) &&
    payload.activityTypes.length > 0 && Number.isSafeInteger(payload.questionQuota) &&
    payload.questionQuota >= 1 && payload.questionQuota <= 10000;
  if (command === "answer") return payload && typeof payload.letter === "string" && payload.letter.length > 0;
  if (command === "submit") return payload === undefined || payload === null ||
    (typeof payload === "object" && !Array.isArray(payload));
  if (command === "checkpoint") return payload && typeof payload === "object" &&
    (payload.snapshot === null || (payload.snapshot && typeof payload.snapshot === "object"));
  if (command === "complete") return payload && ["completed", "skipped", "abandoned"].includes(payload.status) &&
    (payload.details === undefined || (payload.details && typeof payload.details === "object"));
  return payload === undefined || payload === null;
}

export function createStudyCommandDispatcher(handlers = {}) {
  if (!handlers || typeof handlers !== "object" || Array.isArray(handlers)) {
    throw new TypeError("Study command handlers must be an object.");
  }
  return Object.freeze({
    supports(command) {
      return STUDY_COMMANDS.includes(command) && typeof handlers[command] === "function";
    },
    dispatch(command, payload) {
      if (!STUDY_COMMANDS.includes(command)) return { success: false, reason: "unknown_command" };
      if (!validPayload(command, payload)) return { success: false, reason: "invalid_payload" };
      const handler = handlers[command];
      if (typeof handler !== "function") return { success: false, reason: "handler_unavailable" };
      return handler(payload);
    }
  });
}

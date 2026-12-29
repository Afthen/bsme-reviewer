import { isStudyActivityType } from "@core/study/study_types.js";
export const STUDY_COMMANDS = [
    "activity-selection", "launch-mode", "settings", "start", "answer", "submit", "checkpoint",
    "complete", "skip", "finish", "restore", "timeout"
];
function isRecord(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function validActivityTypes(value, { allowEmpty = false } = {}) {
    return Array.isArray(value) && (allowEmpty || value.length > 0) &&
        value.every(isStudyActivityType) && new Set(value).size === value.length;
}
function validPayload(command, payload) {
    if (command === "activity-selection")
        return isRecord(payload) &&
            validActivityTypes(payload.activityTypes, { allowEmpty: true });
    if (command === "launch-mode")
        return isRecord(payload) &&
            (payload.mode === "study" || payload.mode === "test");
    if (command === "settings")
        return isRecord(payload) &&
            Object.keys(payload).length > 0 &&
            Object.entries(payload).every(([key, value]) => (key === "questionCount" && Number.isSafeInteger(value) && typeof value === "number" && value >= 1 && value <= 10000) ||
                (key === "testTimerSeconds" && Number.isSafeInteger(value) && typeof value === "number" && value >= 0 && value <= 359999));
    if (command === "start")
        return isRecord(payload) &&
            validActivityTypes(payload.activityTypes) && Number.isSafeInteger(payload.questionQuota) &&
            typeof payload.questionQuota === "number" && payload.questionQuota >= 1 && payload.questionQuota <= 10000;
    if (command === "answer")
        return isRecord(payload) &&
            typeof payload.letter === "string" && payload.letter.length > 0 &&
            (payload.index === undefined || (Number.isSafeInteger(payload.index) && typeof payload.index === "number" && payload.index >= 0));
    if (command === "submit")
        return payload === undefined || payload === null || isRecord(payload);
    if (command === "checkpoint")
        return isRecord(payload) &&
            (payload.snapshot === null || isRecord(payload.snapshot));
    if (command === "skip")
        return isRecord(payload) &&
            typeof payload.activityId === "string" && payload.activityId.trim().length > 0;
    if (command === "complete")
        return isRecord(payload) &&
            typeof payload.activityId === "string" && payload.activityId.trim().length > 0 &&
            (payload.status === "completed" || payload.status === "skipped" || payload.status === "abandoned") &&
            (payload.details === undefined || isRecord(payload.details));
    return payload === undefined || payload === null;
}
function isStudyCommand(value) {
    return STUDY_COMMANDS.includes(value);
}
export function createStudyCommandDispatcher(handlers = {}) {
    if (!handlers || typeof handlers !== "object" || Array.isArray(handlers)) {
        throw new TypeError("Study command handlers must be an object.");
    }
    return Object.freeze({
        supports(command) {
            return isStudyCommand(command) && typeof handlers[command] === "function";
        },
        dispatch(command, payload) {
            if (!isStudyCommand(command))
                return { success: false, reason: "unknown_command" };
            if (!validPayload(command, payload))
                return { success: false, reason: "invalid_payload" };
            const handler = handlers[command];
            if (typeof handler !== "function")
                return { success: false, reason: "handler_unavailable" };
            return handler(payload);
        }
    });
}
let activeStudyCommandDispatcher = createStudyCommandDispatcher();
export function configureStudyCommandDispatcher(handlers = {}) {
    activeStudyCommandDispatcher = createStudyCommandDispatcher(handlers);
    return activeStudyCommandDispatcher;
}
export function dispatchStudyCommand(command, payload) {
    return activeStudyCommandDispatcher.dispatch(command, payload);
}

import { STUDY_ACTIVITY_TYPES, isStudyActivityType } from "@core/study/study_types.js";
function isRecord(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
export const APP_MODE_STORAGE_KEY = "bsme.appMode";
export const STUDY_ACTIVITY_STORAGE_KEY = "bsme.studyActivityTypes.v1";
export const STUDY_LAUNCH_MODE_STORAGE_KEY = "bsme.studyLaunchMode.v1";
export const STUDY_MCQ_SETTINGS_STORAGE_KEY = "bsme.studyMcqSettings.v1";
export const DEFAULT_STUDY_ACTIVITY_TYPES = Object.freeze([...STUDY_ACTIVITY_TYPES]);
export const STUDY_LAUNCH_MODES = Object.freeze(["study", "test"]);
export const DEFAULT_STUDY_LAUNCH_MODE = "study";
export const DEFAULT_STUDY_MCQ_SETTINGS = Object.freeze({
    questionCount: 25,
    testTimerSeconds: 0
});
export const APP_MODES = Object.freeze(["study", "problems", "mcq"]);
export function normalizeStudyActivityTypes(value) {
    if (!Array.isArray(value))
        return null;
    const selected = [...new Set(value)];
    if (selected.some(type => !isStudyActivityType(type)))
        return null;
    return selected;
}
export function loadStudyActivityTypes(storage) {
    try {
        const raw = storageOrDefault(storage)?.getItem(STUDY_ACTIVITY_STORAGE_KEY);
        if (raw === null || raw === undefined)
            return [...DEFAULT_STUDY_ACTIVITY_TYPES];
        return normalizeStudyActivityTypes(JSON.parse(raw)) ?? [...DEFAULT_STUDY_ACTIVITY_TYPES];
    }
    catch (_) {
        return [...DEFAULT_STUDY_ACTIVITY_TYPES];
    }
}
export function saveStudyActivityTypes(types, storage) {
    const normalized = normalizeStudyActivityTypes(types);
    if (!normalized)
        return { success: false, reason: "invalid_activity_types" };
    try {
        const target = storageOrDefault(storage);
        if (!target || typeof target.setItem !== "function")
            return { success: false, reason: "storage_unavailable" };
        target.setItem(STUDY_ACTIVITY_STORAGE_KEY, JSON.stringify(normalized));
        return { success: true, value: normalized };
    }
    catch (error) {
        return { success: false, reason: "storage_write_failed", error };
    }
}
function storageOrDefault(storage) {
    return storage === undefined ? globalThis.localStorage : storage;
}
export function loadAppMode(storage) {
    try {
        const saved = storageOrDefault(storage)?.getItem(APP_MODE_STORAGE_KEY);
        return APP_MODES.includes(saved) ? saved : "study";
    }
    catch (_) {
        return "study";
    }
}
export function saveAppMode(mode, storage) {
    if (typeof mode !== "string" || !APP_MODES.includes(mode))
        return { success: false, reason: "invalid_mode" };
    try {
        const target = storageOrDefault(storage);
        if (!target || typeof target.setItem !== "function") {
            return { success: false, reason: "storage_unavailable" };
        }
        target.setItem(APP_MODE_STORAGE_KEY, mode);
        return { success: true, value: mode };
    }
    catch (error) {
        return { success: false, reason: "storage_write_failed", error };
    }
}
export function loadStudyLaunchMode(storage) {
    try {
        const saved = storageOrDefault(storage)?.getItem(STUDY_LAUNCH_MODE_STORAGE_KEY);
        return STUDY_LAUNCH_MODES.includes(saved) ? saved : DEFAULT_STUDY_LAUNCH_MODE;
    }
    catch (_) {
        return DEFAULT_STUDY_LAUNCH_MODE;
    }
}
export function saveStudyLaunchMode(mode, storage) {
    if (typeof mode !== "string" || !STUDY_LAUNCH_MODES.includes(mode))
        return { success: false, reason: "invalid_launch_mode" };
    try {
        const target = storageOrDefault(storage);
        if (!target || typeof target.setItem !== "function")
            return { success: false, reason: "storage_unavailable" };
        target.setItem(STUDY_LAUNCH_MODE_STORAGE_KEY, mode);
        return { success: true, value: mode };
    }
    catch (error) {
        return { success: false, reason: "storage_write_failed", error };
    }
}
function normalizeSeconds(value, maximum, fallback) {
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)
        return fallback;
    return Math.min(maximum, value);
}
export function normalizeStudyMcqSettings(value) {
    if (!isRecord(value))
        return null;
    const questionCount = value.questionCount;
    if (typeof questionCount !== "number" || !Number.isSafeInteger(questionCount) || questionCount < 1)
        return null;
    return {
        questionCount: Math.min(10000, questionCount),
        testTimerSeconds: normalizeSeconds(value.testTimerSeconds, 359999, 0)
    };
}
export function loadStudyMcqSettings(storage) {
    try {
        const raw = storageOrDefault(storage)?.getItem(STUDY_MCQ_SETTINGS_STORAGE_KEY);
        if (raw === null || raw === undefined)
            return { ...DEFAULT_STUDY_MCQ_SETTINGS };
        const parsed = normalizeStudyMcqSettings(JSON.parse(raw));
        return parsed ?? { ...DEFAULT_STUDY_MCQ_SETTINGS };
    }
    catch (_) {
        return { ...DEFAULT_STUDY_MCQ_SETTINGS };
    }
}
export function saveStudyMcqSettings(settings, storage) {
    const normalized = normalizeStudyMcqSettings(settings);
    if (!normalized)
        return { success: false, reason: "invalid_mcq_settings" };
    try {
        const target = storageOrDefault(storage);
        if (!target || typeof target.setItem !== "function")
            return { success: false, reason: "storage_unavailable" };
        target.setItem(STUDY_MCQ_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
        return { success: true, value: normalized };
    }
    catch (error) {
        return { success: false, reason: "storage_write_failed", error };
    }
}
export const STUDY_SESSION_SETTINGS_STORAGE_KEY = "bsme.studySessionSettings.v1";
export const DEFAULT_STUDY_SESSION_SETTINGS = Object.freeze({
    questionCount: 25,
    testTimerSeconds: 0
});
export function normalizeStudySessionSettings(value) {
    if (!isRecord(value))
        return null;
    const questionCount = value.questionCount;
    const testTimerSeconds = value.testTimerSeconds;
    if (typeof questionCount !== "number" || !Number.isSafeInteger(questionCount) || questionCount < 1 ||
        typeof testTimerSeconds !== "number" || !Number.isSafeInteger(testTimerSeconds) || testTimerSeconds < 0)
        return null;
    return {
        questionCount: Math.min(10000, questionCount),
        testTimerSeconds: Math.min(359999, testTimerSeconds)
    };
}
export function loadStudySessionSettings(storage) {
    const target = storageOrDefault(storage);
    try {
        const raw = target?.getItem(STUDY_SESSION_SETTINGS_STORAGE_KEY);
        if (raw !== null && raw !== undefined) {
            return normalizeStudySessionSettings(JSON.parse(raw)) ?? { ...DEFAULT_STUDY_SESSION_SETTINGS };
        }
        const legacyRaw = target?.getItem(STUDY_MCQ_SETTINGS_STORAGE_KEY);
        if (legacyRaw !== null && legacyRaw !== undefined) {
            const legacy = normalizeStudyMcqSettings(JSON.parse(legacyRaw));
            if (legacy) {
                const migrated = { questionCount: legacy.questionCount, testTimerSeconds: legacy.testTimerSeconds };
                try {
                    target?.setItem(STUDY_SESSION_SETTINGS_STORAGE_KEY, JSON.stringify(migrated));
                }
                catch (_) {
                    // Keep the readable legacy value for this runtime even when migration
                    // cannot be persisted (for example, a full or read-only storage area).
                }
                return migrated;
            }
        }
        return { ...DEFAULT_STUDY_SESSION_SETTINGS };
    }
    catch (_) {
        return { ...DEFAULT_STUDY_SESSION_SETTINGS };
    }
}
export function saveStudySessionSettings(settings, storage) {
    const normalized = normalizeStudySessionSettings(settings);
    if (!normalized)
        return { success: false, reason: "invalid_session_settings" };
    try {
        const target = storageOrDefault(storage);
        if (!target || typeof target.setItem !== "function")
            return { success: false, reason: "storage_unavailable" };
        target.setItem(STUDY_SESSION_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
        return { success: true, value: normalized };
    }
    catch (error) {
        return { success: false, reason: "storage_write_failed", error };
    }
}

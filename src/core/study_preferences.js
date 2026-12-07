import { STUDY_ACTIVITY_TYPES } from "./study_session.js";

export const APP_MODE_STORAGE_KEY = "bsme.appMode";
export const STUDY_ACTIVITY_STORAGE_KEY = "bsme.studyActivityTypes.v1";
export const STUDY_LAUNCH_MODE_STORAGE_KEY = "bsme.studyLaunchMode.v1";
export const STUDY_MCQ_SETTINGS_STORAGE_KEY = "bsme.studyMcqSettings.v1";
export const STUDY_SESSION_ROUNDS_STORAGE_KEY = "bsme.studySessionRounds.v1";
export const DEFAULT_STUDY_SESSION_ROUNDS = 1;
export const MIN_STUDY_SESSION_ROUNDS = 1;
export const MAX_STUDY_SESSION_ROUNDS = 5;
export const DEFAULT_STUDY_ACTIVITY_TYPES = Object.freeze([...STUDY_ACTIVITY_TYPES]);
export const STUDY_LAUNCH_MODES = Object.freeze(["study", "test"]);
export const DEFAULT_STUDY_LAUNCH_MODE = "study";
export const DEFAULT_STUDY_MCQ_SETTINGS = Object.freeze({
  questionCount: 25,
  studyTimerSeconds: 0,
  testTimerSeconds: 0
});
export const APP_MODES = Object.freeze(["study", "problems", "mcq"]);

export function normalizeStudyActivityTypes(value) {
  if (!Array.isArray(value)) return null;
  const selected = [...new Set(value)];
  if (selected.some(type => !STUDY_ACTIVITY_TYPES.includes(type))) return null;
  return selected;
}
export function loadStudyActivityTypes(storage) {
  try {
    const raw = storageOrDefault(storage)?.getItem(STUDY_ACTIVITY_STORAGE_KEY);
    if (raw === null || raw === undefined) return [...DEFAULT_STUDY_ACTIVITY_TYPES];
    return normalizeStudyActivityTypes(JSON.parse(raw)) ?? [...DEFAULT_STUDY_ACTIVITY_TYPES];
  } catch (_) { return [...DEFAULT_STUDY_ACTIVITY_TYPES]; }
}
export function saveStudyActivityTypes(types, storage) {
  const normalized = normalizeStudyActivityTypes(types);
  if (!normalized) return { success: false, reason: "invalid_activity_types" };
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") return { success: false, reason: "storage_unavailable" };
    target.setItem(STUDY_ACTIVITY_STORAGE_KEY, JSON.stringify(normalized));
    return { success: true, value: normalized };
  } catch (error) { return { success: false, reason: "storage_write_failed", error }; }
}
function storageOrDefault(storage) {
  return storage === undefined ? globalThis.localStorage : storage;
}


export function loadAppMode(storage) {
  try {
    const saved = storageOrDefault(storage)?.getItem(APP_MODE_STORAGE_KEY);
    return APP_MODES.includes(saved) ? saved : "study";
  } catch (_) {
    return "study";
  }
}

export function saveAppMode(mode, storage) {
  if (!APP_MODES.includes(mode)) return { success: false, reason: "invalid_mode" };
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") {
      return { success: false, reason: "storage_unavailable" };
    }
    target.setItem(APP_MODE_STORAGE_KEY, mode);
    return { success: true, value: mode };
  } catch (error) {
    return { success: false, reason: "storage_write_failed", error };
  }
}


export function loadStudyLaunchMode(storage) {
  try {
    const saved = storageOrDefault(storage)?.getItem(STUDY_LAUNCH_MODE_STORAGE_KEY);
    return STUDY_LAUNCH_MODES.includes(saved) ? saved : DEFAULT_STUDY_LAUNCH_MODE;
  } catch (_) {
    return DEFAULT_STUDY_LAUNCH_MODE;
  }
}

export function saveStudyLaunchMode(mode, storage) {
  if (!STUDY_LAUNCH_MODES.includes(mode)) return { success: false, reason: "invalid_launch_mode" };
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") return { success: false, reason: "storage_unavailable" };
    target.setItem(STUDY_LAUNCH_MODE_STORAGE_KEY, mode);
    return { success: true, value: mode };
  } catch (error) {
    return { success: false, reason: "storage_write_failed", error };
  }
}

function normalizeSeconds(value, maximum, fallback) {
  if (!Number.isSafeInteger(value) || value < 0) return fallback;
  return Math.min(maximum, value);
}

export function normalizeStudyMcqSettings(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  if (!Number.isSafeInteger(value.questionCount) || value.questionCount < 1) return null;
  return {
    questionCount: Math.min(10000, value.questionCount),
    studyTimerSeconds: normalizeSeconds(value.studyTimerSeconds, 5999, 0),
    testTimerSeconds: normalizeSeconds(value.testTimerSeconds, 359999, 0)
  };
}

export function loadStudyMcqSettings(storage) {
  try {
    const raw = storageOrDefault(storage)?.getItem(STUDY_MCQ_SETTINGS_STORAGE_KEY);
    if (raw === null || raw === undefined) return { ...DEFAULT_STUDY_MCQ_SETTINGS };
    const parsed = normalizeStudyMcqSettings(JSON.parse(raw));
    return parsed ?? { ...DEFAULT_STUDY_MCQ_SETTINGS };
  } catch (_) {
    return { ...DEFAULT_STUDY_MCQ_SETTINGS };
  }
}

export function saveStudyMcqSettings(settings, storage) {
  const normalized = normalizeStudyMcqSettings(settings);
  if (!normalized) return { success: false, reason: "invalid_mcq_settings" };
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") return { success: false, reason: "storage_unavailable" };
    target.setItem(STUDY_MCQ_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    return { success: true, value: normalized };
  } catch (error) {
    return { success: false, reason: "storage_write_failed", error };
  }
}

export function normalizeStudySessionRounds(value) {
  if (!Number.isSafeInteger(value) ||
      value < MIN_STUDY_SESSION_ROUNDS ||
      value > MAX_STUDY_SESSION_ROUNDS) return null;
  return value;
}

export function loadStudySessionRounds(storage) {
  try {
    const raw = storageOrDefault(storage)?.getItem(STUDY_SESSION_ROUNDS_STORAGE_KEY);
    if (raw === null || raw === undefined) return DEFAULT_STUDY_SESSION_ROUNDS;
    return normalizeStudySessionRounds(JSON.parse(raw)) ?? DEFAULT_STUDY_SESSION_ROUNDS;
  } catch (_) {
    return DEFAULT_STUDY_SESSION_ROUNDS;
  }
}

export function saveStudySessionRounds(rounds, storage) {
  const normalized = normalizeStudySessionRounds(rounds);
  if (normalized === null) return { success: false, reason: "invalid_session_rounds" };
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") {
      return { success: false, reason: "storage_unavailable" };
    }
    target.setItem(STUDY_SESSION_ROUNDS_STORAGE_KEY, JSON.stringify(normalized));
    return { success: true, value: normalized };
  } catch (error) {
    return { success: false, reason: "storage_write_failed", error };
  }
}


export const STUDY_SESSION_SETTINGS_STORAGE_KEY = "bsme.studySessionSettings.v1";
export const DEFAULT_STUDY_SESSION_SETTINGS = Object.freeze({
  questionCount: 25,
  testTimerSeconds: 0
});

export function normalizeStudySessionSettings(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      !Number.isSafeInteger(value.questionCount) || value.questionCount < 1 ||
      !Number.isSafeInteger(value.testTimerSeconds) || value.testTimerSeconds < 0) return null;
  return {
    questionCount: Math.min(10000, value.questionCount),
    testTimerSeconds: Math.min(359999, value.testTimerSeconds)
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
        target?.setItem(STUDY_SESSION_SETTINGS_STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
    return { ...DEFAULT_STUDY_SESSION_SETTINGS };
  } catch (_) {
    return { ...DEFAULT_STUDY_SESSION_SETTINGS };
  }
}

export function saveStudySessionSettings(settings, storage) {
  const normalized = normalizeStudySessionSettings(settings);
  if (!normalized) return { success: false, reason: "invalid_session_settings" };
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") return { success: false, reason: "storage_unavailable" };
    target.setItem(STUDY_SESSION_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    return { success: true, value: normalized };
  } catch (error) {
    return { success: false, reason: "storage_write_failed", error };
  }
}

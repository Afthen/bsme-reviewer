import { STUDY_ACTIVITY_TYPES, isStudyActivityType } from "./study_types.js";
import type { StudyActivityType, StudyLaunchMode } from "./study_types.js";
import { FLOW_SHORT_SESSION_QUESTION_COUNT } from "./flow_state.js";

type AppMode = (typeof APP_MODES)[number];
export interface StudySessionSettings {
  questionCount: number;
  testTimerSeconds: number;
}
export type StudyMcqSettings = StudySessionSettings;
export interface StudyPreferenceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export type StudyPreferenceResult<T> =
  | { success: true; value: T }
  | { success: false; reason: string; error?: unknown };

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}



export const APP_MODE_STORAGE_KEY = "bsme.appMode";
export const STUDY_ACTIVITY_STORAGE_KEY = "bsme.studyActivityTypes.v1";
export const STUDY_LAUNCH_MODE_STORAGE_KEY = "bsme.studyLaunchMode.v1";
export const STUDY_MCQ_SETTINGS_STORAGE_KEY = "bsme.studyMcqSettings.v1";
export const DEFAULT_STUDY_ACTIVITY_TYPES = Object.freeze([...STUDY_ACTIVITY_TYPES]);
export const STUDY_LAUNCH_MODES = Object.freeze(["study", "test", "quick"] as const);
export const DEFAULT_STUDY_LAUNCH_MODE: StudyLaunchMode = "study";
export const DEFAULT_STUDY_MCQ_SETTINGS: Readonly<StudyMcqSettings> = Object.freeze({
  questionCount: FLOW_SHORT_SESSION_QUESTION_COUNT,
  testTimerSeconds: 0
});
export const APP_MODES = Object.freeze(["study", "problems", "mcq"] as const);

export function normalizeStudyActivityTypes(value: unknown): StudyActivityType[] | null {
  if (!Array.isArray(value)) return null;
  const selected: unknown[] = [...new Set(value as unknown[])];
  if (selected.some(type => !isStudyActivityType(type))) return null;
  return selected as StudyActivityType[];
}
export function loadStudyActivityTypes(storage?: StudyPreferenceStorage | null): StudyActivityType[] {
  try {
    const raw = storageOrDefault(storage)?.getItem(STUDY_ACTIVITY_STORAGE_KEY);
    if (raw === null || raw === undefined) return [...DEFAULT_STUDY_ACTIVITY_TYPES];
    return normalizeStudyActivityTypes(JSON.parse(raw)) ?? [...DEFAULT_STUDY_ACTIVITY_TYPES];
  } catch (_) { return [...DEFAULT_STUDY_ACTIVITY_TYPES]; }
}
export function saveStudyActivityTypes(types: unknown, storage?: StudyPreferenceStorage | null): StudyPreferenceResult<StudyActivityType[]> {
  const normalized = normalizeStudyActivityTypes(types);
  if (!normalized) return { success: false, reason: "invalid_activity_types" };
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") return { success: false, reason: "storage_unavailable" };
    target.setItem(STUDY_ACTIVITY_STORAGE_KEY, JSON.stringify(normalized));
    return { success: true, value: normalized };
  } catch (error) { return { success: false, reason: "storage_write_failed", error }; }
}
function storageOrDefault(storage?: StudyPreferenceStorage | null): StudyPreferenceStorage | null | undefined {
  return storage === undefined ? globalThis.localStorage : storage;
}


export function loadAppMode(storage?: StudyPreferenceStorage | null): AppMode {
  try {
    const saved = storageOrDefault(storage)?.getItem(APP_MODE_STORAGE_KEY);
    return APP_MODES.includes(saved as AppMode) ? saved as AppMode : "study";
  } catch (_) {
    return "study";
  }
}

export function saveAppMode(mode: unknown, storage?: StudyPreferenceStorage | null): StudyPreferenceResult<AppMode> {
  if (typeof mode !== "string" || !(APP_MODES as readonly string[]).includes(mode)) return { success: false, reason: "invalid_mode" };
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") {
      return { success: false, reason: "storage_unavailable" };
    }
    target.setItem(APP_MODE_STORAGE_KEY, mode as AppMode);
    return { success: true, value: mode as AppMode };
  } catch (error) {
    return { success: false, reason: "storage_write_failed", error };
  }
}


export function loadStudyLaunchMode(storage?: StudyPreferenceStorage | null): StudyLaunchMode {
  try {
    const saved = storageOrDefault(storage)?.getItem(STUDY_LAUNCH_MODE_STORAGE_KEY);
    return STUDY_LAUNCH_MODES.includes(saved as StudyLaunchMode) ? saved as StudyLaunchMode : DEFAULT_STUDY_LAUNCH_MODE;
  } catch (_) {
    return DEFAULT_STUDY_LAUNCH_MODE;
  }
}

export function saveStudyLaunchMode(mode: unknown, storage?: StudyPreferenceStorage | null): StudyPreferenceResult<StudyLaunchMode> {
  if (typeof mode !== "string" || !(STUDY_LAUNCH_MODES as readonly string[]).includes(mode)) return { success: false, reason: "invalid_launch_mode" };
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") return { success: false, reason: "storage_unavailable" };
    target.setItem(STUDY_LAUNCH_MODE_STORAGE_KEY, mode as StudyLaunchMode);
    return { success: true, value: mode as StudyLaunchMode };
  } catch (error) {
    return { success: false, reason: "storage_write_failed", error };
  }
}

function normalizeSeconds(value: unknown, maximum: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) return fallback;
  return Math.min(maximum, value);
}

export function normalizeStudyMcqSettings(value: unknown): StudyMcqSettings | null {
  if (!isRecord(value)) return null;
  const questionCount = value.questionCount;
  if (typeof questionCount !== "number" || !Number.isSafeInteger(questionCount) || questionCount < 1) return null;
  return {
    questionCount: Math.min(10000, questionCount),
    testTimerSeconds: normalizeSeconds(value.testTimerSeconds, 359999, 0)
  };
}

export function loadStudyMcqSettings(storage?: StudyPreferenceStorage | null): StudyMcqSettings {
  try {
    const raw = storageOrDefault(storage)?.getItem(STUDY_MCQ_SETTINGS_STORAGE_KEY);
    if (raw === null || raw === undefined) return { ...DEFAULT_STUDY_MCQ_SETTINGS };
    const parsed = normalizeStudyMcqSettings(JSON.parse(raw));
    return parsed ?? { ...DEFAULT_STUDY_MCQ_SETTINGS };
  } catch (_) {
    return { ...DEFAULT_STUDY_MCQ_SETTINGS };
  }
}

export function saveStudyMcqSettings(settings: unknown, storage?: StudyPreferenceStorage | null): StudyPreferenceResult<StudyMcqSettings> {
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

export const STUDY_SESSION_SETTINGS_STORAGE_KEY = "bsme.studySessionSettings.v1";
export const DEFAULT_STUDY_SESSION_SETTINGS: Readonly<StudySessionSettings> = Object.freeze({
  questionCount: FLOW_SHORT_SESSION_QUESTION_COUNT,
  testTimerSeconds: 0
});

export function normalizeStudySessionSettings(value: unknown): StudySessionSettings | null {
  if (!isRecord(value)) return null;
  const questionCount = value.questionCount;
  const testTimerSeconds = value.testTimerSeconds;
  if (typeof questionCount !== "number" || !Number.isSafeInteger(questionCount) || questionCount < 1 ||
      typeof testTimerSeconds !== "number" || !Number.isSafeInteger(testTimerSeconds) || testTimerSeconds < 0) return null;
  return {
    questionCount: Math.min(10000, questionCount),
    testTimerSeconds: Math.min(359999, testTimerSeconds)
  };
}

export function loadStudySessionSettings(storage?: StudyPreferenceStorage | null): StudySessionSettings {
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
        } catch (_) {
          // Keep the readable legacy value for this runtime even when migration
          // cannot be persisted (for example, a full or read-only storage area).
        }
        return migrated;
      }
    }
    return { ...DEFAULT_STUDY_SESSION_SETTINGS };
  } catch (_) {
    return { ...DEFAULT_STUDY_SESSION_SETTINGS };
  }
}

export function saveStudySessionSettings(settings: unknown, storage?: StudyPreferenceStorage | null): StudyPreferenceResult<StudySessionSettings> {
  const normalized = normalizeStudySessionSettings(settings);
  if (!normalized) return { success: false, reason: "invalid_session_settings" };
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") return { success: false, reason: "storage_unavailable" };
    target.setItem(STUDY_SESSION_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    return { success: true, value: normalized };
  } catch (error) { return { success: false, reason: "storage_write_failed", error }; }
}

export const STUDY_HINT_TIMINGS = Object.freeze(["on-request", "after-wrong-answer"] as const);
export type StudyHintTiming = (typeof STUDY_HINT_TIMINGS)[number];
export const STUDY_WORKED_EXAMPLE_FREQUENCIES = Object.freeze(["repeated-wrong-answer", "every-wrong-answer"] as const);
export type StudyWorkedExampleFrequency = (typeof STUDY_WORKED_EXAMPLE_FREQUENCIES)[number];
export interface StudySupportSettings {
  hintTiming: StudyHintTiming;
  workedExampleFrequency: StudyWorkedExampleFrequency;
}
export const STUDY_SUPPORT_SETTINGS_STORAGE_KEY = "bsme.studySupportSettings.v1";
export const DEFAULT_STUDY_SUPPORT_SETTINGS: Readonly<StudySupportSettings> = Object.freeze({
  hintTiming: "on-request",
  workedExampleFrequency: "repeated-wrong-answer"
});

export function normalizeStudySupportSettings(value: unknown): StudySupportSettings | null {
  if (!isRecord(value)) return null;
  const hintTiming = value.hintTiming;
  const workedExampleFrequency = value.workedExampleFrequency;
  if (typeof hintTiming !== "string" || !(STUDY_HINT_TIMINGS as readonly string[]).includes(hintTiming)) return null;
  if (typeof workedExampleFrequency !== "string" || !(STUDY_WORKED_EXAMPLE_FREQUENCIES as readonly string[]).includes(workedExampleFrequency)) return null;
  return {
    hintTiming: hintTiming as StudyHintTiming,
    workedExampleFrequency: workedExampleFrequency as StudyWorkedExampleFrequency
  };
}

export function loadStudySupportSettings(storage?: StudyPreferenceStorage | null): StudySupportSettings {
  try {
    const raw = storageOrDefault(storage)?.getItem(STUDY_SUPPORT_SETTINGS_STORAGE_KEY);
    if (raw === null || raw === undefined) return { ...DEFAULT_STUDY_SUPPORT_SETTINGS };
    return normalizeStudySupportSettings(JSON.parse(raw)) ?? { ...DEFAULT_STUDY_SUPPORT_SETTINGS };
  } catch (_) {
    return { ...DEFAULT_STUDY_SUPPORT_SETTINGS };
  }
}

export function saveStudySupportSettings(settings: unknown, storage?: StudyPreferenceStorage | null): StudyPreferenceResult<StudySupportSettings> {
  const normalized = normalizeStudySupportSettings(settings);
  if (!normalized) return { success: false, reason: "invalid_support_settings" };
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") return { success: false, reason: "storage_unavailable" };
    target.setItem(STUDY_SUPPORT_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    return { success: true, value: normalized };
  } catch (error) { return { success: false, reason: "storage_write_failed", error }; }
}

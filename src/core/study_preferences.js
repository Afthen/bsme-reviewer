import { STUDY_ACTIVITY_TYPES } from "./study_session.js";

export const APP_MODE_STORAGE_KEY = "bsme.appMode";
export const STUDY_ACTIVITY_STORAGE_KEY = "bsme.studyActivityTypes.v1";
export const DEFAULT_STUDY_ACTIVITY_TYPES = Object.freeze([...STUDY_ACTIVITY_TYPES]);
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


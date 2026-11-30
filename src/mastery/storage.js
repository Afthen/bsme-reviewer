/**
 * src/mastery/storage.js
 * Persistence for discounted Beta evidence and one cumulative material-work clock.
 * MCQ mastery remains an independent store.
 */

export const STORAGE_KEY_MASTERY = "me_mastery_evidence_v4";
export const STORAGE_KEY_MASTERY_WORK = "me_mastery_work_v4";
export const STORAGE_KEY_MCQ_MASTERY = "me_mcq_mastery";
export const STORAGE_KEY_LEGACY_MASTERY = "me_mastery_global";
export const STORAGE_KEY_LEGACY_MASTERY_MIGRATION = "me_mastery_legacy_v4_migrated";

const memFallback = new Map();

function getStorage() {
  if (typeof localStorage !== "undefined") return localStorage;
  return {
    getItem: key => memFallback.get(key) ?? null,
    setItem: (key, value) => { memFallback.set(key, String(value)); },
    removeItem: key => { memFallback.delete(key); },
    clear: () => { memFallback.clear(); }
  };
}

function readObject(key) {
  const raw = getStorage().getItem(key);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

export function readMcqMasteryStore() {
  return readObject(STORAGE_KEY_MCQ_MASTERY);
}

export function writeMcqMasteryStore(mcqMastery) {
  getStorage().setItem(STORAGE_KEY_MCQ_MASTERY, JSON.stringify(mcqMastery || {}));
}

export function readMasteryStore() {
  return readObject(STORAGE_KEY_MASTERY);
}

export function writeMasteryStore(masteryState) {
  getStorage().setItem(STORAGE_KEY_MASTERY, JSON.stringify(masteryState || {}));
}

/**
 * Read the pre-v4 browser store without changing it. It remains available as
 * an archive after migration so a failed migration never destroys user data.
 */
export function readLegacyMasteryStore() {
  return readObject(STORAGE_KEY_LEGACY_MASTERY);
}

export function hasLegacyMasteryMigrationRun() {
  return getStorage().getItem(STORAGE_KEY_LEGACY_MASTERY_MIGRATION) === "1";
}

export function markLegacyMasteryMigrationRun() {
  getStorage().setItem(STORAGE_KEY_LEGACY_MASTERY_MIGRATION, "1");
}

export function readMasteryWorkClock() {
  const value = Number(getStorage().getItem(STORAGE_KEY_MASTERY_WORK));
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

export function writeMasteryWorkClock(work) {
  const value = Number.isFinite(work) && work >= 0 ? work : 0;
  getStorage().setItem(STORAGE_KEY_MASTERY_WORK, String(value));
  return value;
}

/** Version 4 is the discounted-evidence model; older tick histories are not compatible. */
export function serializeMasteryPayload(masteryState, masteryWork = 0) {
  return JSON.stringify({
    version: 4,
    exportedAt: new Date().toISOString(),
    masteryWork,
    masteryState,
    mcqMastery: readMcqMasteryStore()
  }, null, 2);
}

export function parseMasteryPayload(jsonStr) {
  try {
    const data = JSON.parse(jsonStr);
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { success: false, reason: "Malformed mastery payload" };
    }
    if (data.version !== 4) {
      return { success: false, reason: "Unsupported mastery model version" };
    }

    const source = data.masteryState;
    const newState = {};
    let validRecords = 0;
    if (source && typeof source === "object" && !Array.isArray(source)) {
      for (const [key, record] of Object.entries(source)) {
        if (!record || typeof record !== "object" ||
            !Number.isFinite(record.successes) || record.successes < 0 ||
            !Number.isFinite(record.failures) || record.failures < 0 ||
            !Number.isFinite(record.lastWork) || record.lastWork < 0) {
          continue;
        }
        newState[key] = {
          successes: record.successes,
          failures: record.failures,
          attempts: Number.isFinite(record.attempts)
            ? Math.max(0, Math.trunc(record.attempts))
            : 0,
          partialAttempts: Number.isFinite(record.partialAttempts)
            ? Math.max(0, Math.trunc(record.partialAttempts))
            : 0,
          lastWork: record.lastWork
        };
        validRecords++;
      }
    }

    const masteryWork = Number(data.masteryWork);
    if (!Number.isFinite(masteryWork) || masteryWork < 0) {
      return { success: false, reason: "Invalid cumulative mastery-work clock" };
    }
    for (const record of Object.values(newState)) {
      record.lastWork = Math.min(record.lastWork, masteryWork);
    }

    const mcqMastery = data.mcqMastery &&
      typeof data.mcqMastery === "object" &&
      !Array.isArray(data.mcqMastery)
      ? data.mcqMastery
      : null;

    if (validRecords === 0 && !mcqMastery) {
      return { success: false, reason: "No valid mastery records found in file" };
    }

    return { success: true, newState, masteryWork, mcqMastery };
  } catch (error) {
    return { success: false, reason: error.message };
  }
}

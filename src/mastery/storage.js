/**
 * src/mastery/storage.js
 * Low-level persistence, topic-scoped ticks, and JSON payload serialization.
 */

export const STORAGE_KEY_TOPIC_TICKS = "me_topic_ticks";
export const STORAGE_KEY_MASTERY = "me_mastery_global";
export const STORAGE_KEY_MCQ_MASTERY = "me_mcq_mastery";
export const STORAGE_KEY_MASTERY_CLOCK_VERSION = "me_mastery_clock_version";

const memFallback = new Map();
function getStorage() {
  if (typeof localStorage !== "undefined") return localStorage;
  return {
    getItem: k => memFallback.get(k) ?? null,
    setItem: (k, v) => { memFallback.set(k, String(v)); },
    removeItem: k => { memFallback.delete(k); },
    clear: () => { memFallback.clear(); }
  };
}

export function readMcqMasteryStore() {
  const raw = getStorage().getItem(STORAGE_KEY_MCQ_MASTERY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === "object" && !Array.isArray(parsed)) ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

export function writeMcqMasteryStore(mcqMastery) {
  getStorage().setItem(STORAGE_KEY_MCQ_MASTERY, JSON.stringify(mcqMastery));
}

export function getTopicTicksMap() {
  const raw = getStorage().getItem(STORAGE_KEY_TOPIC_TICKS);
  if (raw) {
    try { return JSON.parse(raw) || {}; } catch { return {}; }
  }
  return {};
}

export function getTopicTick(scopeKey = "common") {
  const map = getTopicTicksMap();
  return map[scopeKey] || 0;
}

export function incrementTopicTick(scopeKey = "common") {
  const map = getTopicTicksMap();
  map[scopeKey] = (map[scopeKey] || 0) + 1;
  getStorage().setItem(STORAGE_KEY_TOPIC_TICKS, JSON.stringify(map));
  return map[scopeKey];
}

export function getGlobalTick() {
  return getTopicTick("common");
}

export function incrementGlobalTick() {
  return incrementTopicTick("common");
}

export function readMasteryStore() {
  const raw = getStorage().getItem(STORAGE_KEY_MASTERY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === "object" && !Array.isArray(parsed)) ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

export function writeMasteryStore(masteryState) {
  getStorage().setItem(STORAGE_KEY_MASTERY, JSON.stringify(masteryState));
}

/**
 * Version 2 advanced the clock for every generated problem, including refreshes
 * and skips. Version 3 advances only after a submitted or revealed step. Old
 * tick distances therefore include events that no longer count; preserve the
 * attempt histories but reset their ages once during this semantic migration.
 */
export function migrateMasteryClockModel() {
  const storage = getStorage();
  if (storage.getItem(STORAGE_KEY_MASTERY_CLOCK_VERSION) === "3") return false;

  const state = readMasteryStore();
  for (const record of Object.values(state)) {
    if (record && Array.isArray(record.attempts)) record.lastTick = 0;
  }

  writeMasteryStore(state);
  storage.setItem(STORAGE_KEY_TOPIC_TICKS, JSON.stringify({}));
  storage.setItem(STORAGE_KEY_MASTERY_CLOCK_VERSION, "3");
  return true;
}

export function serializeMasteryPayload(masteryState) {
  const payload = {
    version: 3,
    exportedAt: new Date().toISOString(),
    topicTicks: getTopicTicksMap(),
    masteryState,
    mcqMastery: readMcqMasteryStore()
  };
  return JSON.stringify(payload, null, 2);
}

export function parseMasteryPayload(jsonStr) {
  try {
    const data = JSON.parse(jsonStr);
    if (!data || typeof data !== "object") return { success: false, reason: "Malformed JSON" };

    const payloadVersion = Number(data.version) || 1;
    const state = (data.masteryState && typeof data.masteryState === "object") ? data.masteryState : data;
    const newState = {};
    let validRecords = 0;

    for (const [k, v] of Object.entries(state)) {
      if (v && Array.isArray(v.attempts)) {
        newState[k] = {
          attempts: v.attempts.map(Boolean),
          // Version 2 and earlier used an answer-field clock. Its values are
          // incompatible with the once-per-problem clock in version 3.
          lastTick: payloadVersion >= 3 && typeof v.lastTick === "number" ? v.lastTick : 0
        };
        validRecords++;
      }
    }

    const hasMcq = data.mcqMastery && typeof data.mcqMastery === "object" && !Array.isArray(data.mcqMastery);
    if (validRecords === 0 && !hasMcq) {
      return { success: false, reason: "No valid mastery records found in file" };
    }

    if (payloadVersion >= 3 && data.topicTicks && typeof data.topicTicks === "object") {
      getStorage().setItem(STORAGE_KEY_TOPIC_TICKS, JSON.stringify(data.topicTicks));
    } else {
      getStorage().setItem(STORAGE_KEY_TOPIC_TICKS, JSON.stringify({}));
    }
    if (hasMcq) {
      writeMcqMasteryStore(data.mcqMastery);
    }

    return { success: true, newState };
  } catch (err) {
    return { success: false, reason: err.message };
  }
}

import test from "node:test";
import assert from "node:assert/strict";
import {
  APP_MODES,
  APP_MODE_STORAGE_KEY,
  STUDY_ACTIVITY_STORAGE_KEY,
  DEFAULT_STUDY_ACTIVITY_TYPES,
  STUDY_LAUNCH_MODE_STORAGE_KEY,
  STUDY_MCQ_SETTINGS_STORAGE_KEY,
  DEFAULT_STUDY_MCQ_SETTINGS,
  STUDY_SESSION_SETTINGS_STORAGE_KEY,
  DEFAULT_STUDY_SESSION_SETTINGS,
  loadStudySessionSettings,
  saveStudySessionSettings,
  normalizeStudySessionSettings,
  loadStudyActivityTypes,
  saveStudyActivityTypes,
  loadAppMode,
  saveAppMode,
  loadStudyLaunchMode,
  saveStudyLaunchMode,
  loadStudyMcqSettings,
  saveStudyMcqSettings,
  normalizeStudyMcqSettings,
  STUDY_SUPPORT_SETTINGS_STORAGE_KEY,
  DEFAULT_STUDY_SUPPORT_SETTINGS,
  loadStudySupportSettings,
  saveStudySupportSettings,
  normalizeStudySupportSettings,
} from "@core/study/study_preferences.js";
import type { StudyPreferenceStorage } from "@core/study/study_preferences.js";
import { STUDY_ACTIVITY_TYPES } from "@core/study/study_session.js";

function createStorage(initial: Record<string, string> = {}): StudyPreferenceStorage & { values: Map<string, string> } {
  const values = new Map<string, string>(Object.entries(initial));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)); },
    removeItem: (key: string) => values.delete(key)
  };
}

test("every top-level app mode survives a storage round trip", () => {
  const storage = createStorage();
  for (const mode of APP_MODES) {
    assert.equal(saveAppMode(mode, storage).success, true);
    assert.equal(storage.getItem(APP_MODE_STORAGE_KEY), mode);
    assert.equal(loadAppMode(storage), mode);
  }
});

test("invalid and corrupted app-mode values safely fall back to Study", () => {
  const storage = createStorage({ [APP_MODE_STORAGE_KEY]: "unknown-mode" });
  assert.equal(loadAppMode(storage), "study");
  assert.equal(saveAppMode("not-a-mode", storage).reason, "invalid_mode");
  storage.setItem(APP_MODE_STORAGE_KEY, "{corrupt");
  assert.equal(loadAppMode(storage), "study");
});

test("selected Study Modes persist in user-defined order", () => {
  const storage = createStorage();
  const selected = ["mcq", "unit-conversion", "problem"];
  const saved = saveStudyActivityTypes(selected, storage);
  assert.equal(saved.success, true);
  assert.deepEqual(saved.value, selected);
  assert.deepEqual(JSON.parse(storage.getItem(STUDY_ACTIVITY_STORAGE_KEY)), selected);
  assert.deepEqual(loadStudyActivityTypes(storage), selected);
});

test("Study Modes restore safe defaults for missing or corrupted values and reject unknown modes", () => {
  const storage = createStorage();
  assert.deepEqual(loadStudyActivityTypes(storage), DEFAULT_STUDY_ACTIVITY_TYPES);
  storage.setItem(STUDY_ACTIVITY_STORAGE_KEY, JSON.stringify(["problem", "problem", "mcq"]));
  assert.deepEqual(loadStudyActivityTypes(storage), ["problem", "mcq"]);
  storage.setItem(STUDY_ACTIVITY_STORAGE_KEY, JSON.stringify(["problem", "not-a-mode"]));
  assert.deepEqual(loadStudyActivityTypes(storage), DEFAULT_STUDY_ACTIVITY_TYPES);
  storage.setItem(STUDY_ACTIVITY_STORAGE_KEY, "{broken");
  assert.deepEqual(loadStudyActivityTypes(storage), DEFAULT_STUDY_ACTIVITY_TYPES);
  assert.equal(saveStudyActivityTypes(["not-a-mode"], storage).reason, "invalid_activity_types");
});

test("Study Modes persistence fails safely when storage throws or is unavailable", () => {
  const failingStorage = {
    getItem() { throw new Error("storage unavailable"); },
    setItem() { throw new Error("quota exceeded"); }
  };
  assert.deepEqual(loadStudyActivityTypes(failingStorage), DEFAULT_STUDY_ACTIVITY_TYPES);
  assert.equal(saveStudyActivityTypes(["problem"], failingStorage).success, false);
  assert.equal(saveStudyActivityTypes(["problem"], null).reason, "storage_unavailable");
});


test("Study Modes derive their canonical option inventory and default order from the activity engine", () => {
  assert.deepEqual(DEFAULT_STUDY_ACTIVITY_TYPES, STUDY_ACTIVITY_TYPES);
});


test("Study/Test launch preference persists independently of selected Study activities", () => {
  const storage = createStorage();
  assert.equal(loadStudyLaunchMode(storage), "study");
  assert.equal(saveStudyLaunchMode("test", storage).success, true);
  assert.equal(storage.getItem(STUDY_LAUNCH_MODE_STORAGE_KEY), "test");
  assert.equal(loadStudyLaunchMode(storage), "test");
  assert.deepEqual(loadStudyActivityTypes(storage), DEFAULT_STUDY_ACTIVITY_TYPES);
  assert.equal(saveStudyLaunchMode("unknown", storage).reason, "invalid_launch_mode");
  storage.setItem(STUDY_LAUNCH_MODE_STORAGE_KEY, "{broken");
  assert.equal(loadStudyLaunchMode(storage), "study");
});

test("Study MCQ count and mode-specific timers round-trip with safe bounds", () => {
  const storage = createStorage();
  assert.deepEqual(loadStudyMcqSettings(storage), DEFAULT_STUDY_MCQ_SETTINGS);
  const configured = {
    questionCount: 42,
    testTimerSeconds: 3725
  };
  assert.equal(saveStudyMcqSettings(configured, storage).success, true);
  assert.deepEqual(JSON.parse(storage.getItem(STUDY_MCQ_SETTINGS_STORAGE_KEY)), configured);
  assert.deepEqual(loadStudyMcqSettings(storage), configured);
  assert.deepEqual(normalizeStudyMcqSettings({
    questionCount: 50000, testTimerSeconds: 999999
  }), {
    questionCount: 10000, testTimerSeconds: 359999
  });
  assert.equal(normalizeStudyMcqSettings({ questionCount: 0, testTimerSeconds: 0 }), null);
  storage.setItem(STUDY_MCQ_SETTINGS_STORAGE_KEY, "{broken");
  assert.deepEqual(loadStudyMcqSettings(storage), DEFAULT_STUDY_MCQ_SETTINGS);
});

test("Study launcher preferences fail safely when browser storage is unavailable", () => {
  const failingStorage = {
    getItem() { throw new Error("storage unavailable"); },
    setItem() { throw new Error("quota exceeded"); }
  };
  assert.equal(loadStudyLaunchMode(failingStorage), "study");
  assert.deepEqual(loadStudyMcqSettings(failingStorage), DEFAULT_STUDY_MCQ_SETTINGS);
  assert.equal(saveStudyLaunchMode("test", failingStorage).success, false);
  assert.equal(saveStudyMcqSettings(DEFAULT_STUDY_MCQ_SETTINGS, failingStorage).success, false);
  assert.equal(saveStudyMcqSettings(DEFAULT_STUDY_MCQ_SETTINGS, null).reason, "storage_unavailable");
});



test("session question count and Test-only timer migrate non-destructively from legacy MCQ preferences", () => {
  const storage = createStorage({
    [STUDY_MCQ_SETTINGS_STORAGE_KEY]: JSON.stringify({
      questionCount: 42, studyTimerSeconds: 95, testTimerSeconds: 3725
    })
  });
  assert.deepEqual(loadStudySessionSettings(storage), {
    questionCount: 42, testTimerSeconds: 3725
  });
  assert.deepEqual(JSON.parse(storage.getItem(STUDY_SESSION_SETTINGS_STORAGE_KEY)), {
    questionCount: 42, testTimerSeconds: 3725
  });
  assert.ok(storage.getItem(STUDY_MCQ_SETTINGS_STORAGE_KEY), "legacy preference remains available to older standalone MCQ state");
});

test("readable legacy session settings survive a failed migration write", () => {
  const storage = {
    getItem(key) {
      return key === STUDY_MCQ_SETTINGS_STORAGE_KEY
        ? JSON.stringify({ questionCount: 17, studyTimerSeconds: 60, testTimerSeconds: 900 })
        : null;
    },
    setItem() { throw new Error("storage is read-only"); }
  };
  assert.deepEqual(loadStudySessionSettings(storage), {
    questionCount: 17,
    testTimerSeconds: 900
  });
});

test("session settings validate bounds, recover corruption, and preserve safe defaults", () => {
  const storage = createStorage();
  assert.deepEqual(loadStudySessionSettings(storage), DEFAULT_STUDY_SESSION_SETTINGS);
  assert.equal(saveStudySessionSettings({ questionCount: 10001, testTimerSeconds: 0 }, storage).success, true);
  assert.deepEqual(loadStudySessionSettings(storage), { questionCount: 10000, testTimerSeconds: 0 });
  assert.deepEqual(normalizeStudySessionSettings({ questionCount: 0, testTimerSeconds: 0 }), null);
  assert.deepEqual(normalizeStudySessionSettings({ questionCount: 5, testTimerSeconds: -1 }), null);
  assert.deepEqual(normalizeStudySessionSettings({ questionCount: 5, testTimerSeconds: 999999 }), {
    questionCount: 5, testTimerSeconds: 359999
  });
  storage.setItem(STUDY_SESSION_SETTINGS_STORAGE_KEY, "{broken");
  assert.deepEqual(loadStudySessionSettings(storage), DEFAULT_STUDY_SESSION_SETTINGS);
});

test("session settings fail safely when storage is unavailable", () => {
  const failingStorage = {
    getItem() { throw new Error("storage unavailable"); },
    setItem() { throw new Error("quota exceeded"); }
  };
  assert.deepEqual(loadStudySessionSettings(failingStorage), DEFAULT_STUDY_SESSION_SETTINGS);
  assert.equal(saveStudySessionSettings(DEFAULT_STUDY_SESSION_SETTINGS, failingStorage).success, false);
  assert.equal(saveStudySessionSettings(DEFAULT_STUDY_SESSION_SETTINGS, null).reason, "storage_unavailable");
});

test("support settings round-trip hint timing and worked-example frequency with safe defaults", () => {
  const storage = createStorage();
  assert.deepEqual(loadStudySupportSettings(storage), DEFAULT_STUDY_SUPPORT_SETTINGS);
  assert.equal(saveStudySupportSettings({
    hintTiming: "after-wrong-answer",
    workedExampleFrequency: "every-wrong-answer"
  }, storage).success, true);
  assert.deepEqual(loadStudySupportSettings(storage), {
    hintTiming: "after-wrong-answer",
    workedExampleFrequency: "every-wrong-answer"
  });
  assert.deepEqual(normalizeStudySupportSettings({ hintTiming: "sometimes", workedExampleFrequency: "every-wrong-answer" }), null);
  assert.deepEqual(normalizeStudySupportSettings({ hintTiming: "on-request", workedExampleFrequency: "never" }), null);
  storage.setItem(STUDY_SUPPORT_SETTINGS_STORAGE_KEY, "{broken");
  assert.deepEqual(loadStudySupportSettings(storage), DEFAULT_STUDY_SUPPORT_SETTINGS);
  assert.equal(saveStudySupportSettings(DEFAULT_STUDY_SUPPORT_SETTINGS, null).reason, "storage_unavailable");
});

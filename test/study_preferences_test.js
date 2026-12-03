import test from "node:test";
import assert from "node:assert/strict";
import {
  APP_MODES,
  APP_MODE_STORAGE_KEY,
  STUDY_SETUP_STORAGE_KEY,
  DEFAULT_STUDY_SETUP_SELECTION,
  STUDY_ACTIVITY_STORAGE_KEY,
  DEFAULT_STUDY_ACTIVITY_TYPES,
  loadStudyActivityTypes,
  saveStudyActivityTypes,
  loadAppMode,
  saveAppMode,
  loadStudySetupSelection,
  saveStudySetupSelection
} from "../src/core/study_preferences.js";
import { STUDY_RECIPES, STUDY_ROUND_OPTIONS, STUDY_ACTIVITY_TYPES } from "../src/core/study_session.js";

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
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

test("every Study preset and supported round count survives refresh storage", () => {
  const storage = createStorage();
  for (const recipe of Object.keys(STUDY_RECIPES)) {
    for (const rounds of STUDY_ROUND_OPTIONS) {
      const selection = { recipe, rounds };
      const saved = saveStudySetupSelection(selection, storage);
      assert.equal(saved.success, true);
      assert.deepEqual(loadStudySetupSelection(storage), selection);
    }
  }
  assert.deepEqual(DEFAULT_STUDY_SETUP_SELECTION, { recipe: "balanced-mix", rounds: 1 });
});

test("invalid or corrupted Study setup preferences restore a safe default", () => {
  const storage = createStorage();
  for (const invalid of [
    null,
    {},
    { recipe: "missing-recipe", rounds: 1 },
    { recipe: "balanced-mix", rounds: 4 },
    { recipe: "balanced-mix", rounds: "3" }
  ]) {
    storage.setItem(STUDY_SETUP_STORAGE_KEY, JSON.stringify(invalid));
    assert.deepEqual(loadStudySetupSelection(storage), DEFAULT_STUDY_SETUP_SELECTION);
    assert.equal(saveStudySetupSelection(invalid, storage).reason, "invalid_selection");
  }
  storage.setItem(STUDY_SETUP_STORAGE_KEY, "not-json");
  assert.deepEqual(loadStudySetupSelection(storage), DEFAULT_STUDY_SETUP_SELECTION);
});

test("storage exceptions do not crash mode or Study setup restoration", () => {
  const storage = {
    getItem() { throw new Error("storage unavailable"); },
    setItem() { throw new Error("quota exceeded"); }
  };
  assert.equal(loadAppMode(storage), "study");
  assert.deepEqual(loadStudySetupSelection(storage), DEFAULT_STUDY_SETUP_SELECTION);
  assert.equal(saveAppMode("mcq", storage).success, false);
  assert.equal(saveStudySetupSelection({ recipe: "mcq-focus", rounds: 2 }, storage).success, false);
});


test("writes fail explicitly when no storage provider exists", () => {
  assert.equal(saveAppMode("problems", null).reason, "storage_unavailable");
  assert.equal(saveStudySetupSelection({ recipe: "problem-focus", rounds: 1 }, null).reason,
    "storage_unavailable");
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

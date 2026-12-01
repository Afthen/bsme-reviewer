import test from "node:test";
import assert from "node:assert/strict";
import {
  APP_MODES,
  APP_MODE_STORAGE_KEY,
  STUDY_SETUP_STORAGE_KEY,
  DEFAULT_STUDY_SETUP_SELECTION,
  loadAppMode,
  saveAppMode,
  loadStudySetupSelection,
  saveStudySetupSelection,
  STUDY_ACTIVITY_TYPES,
  STUDY_ACTIVITY_STORAGE_KEY,
  DEFAULT_STUDY_ACTIVITY_TYPES,
  loadStudyActivityTypes,
  saveStudyActivityTypes
} from "../src/core/study_preferences.js";
import { STUDY_RECIPES, STUDY_ROUND_OPTIONS } from "../src/core/study_session.js";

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

test("multi-select study activity types persist independently in canonical order", () => {
  const storage = createStorage();
  const saved = saveStudyActivityTypes([...STUDY_ACTIVITY_TYPES].reverse(), storage);
  assert.equal(saved.success, true);
  assert.deepEqual(saved.value, [...STUDY_ACTIVITY_TYPES]);
  assert.deepEqual(loadStudyActivityTypes(storage), [...STUDY_ACTIVITY_TYPES]);
  assert.deepEqual(DEFAULT_STUDY_ACTIVITY_TYPES, [...STUDY_ACTIVITY_TYPES]);
});
test("activity selection permits an empty set but rejects malformed and unknown values", () => {
  const storage = createStorage();
  assert.deepEqual(saveStudyActivityTypes([], storage).value, []);
  assert.deepEqual(loadStudyActivityTypes(storage), []);
  for (const invalid of [null, "problem", ["problem", "unknown"], [1]]) {
    assert.equal(saveStudyActivityTypes(invalid, storage).reason, "invalid_activity_types");
    storage.setItem(STUDY_ACTIVITY_STORAGE_KEY, JSON.stringify(invalid));
    assert.deepEqual(loadStudyActivityTypes(storage), [...DEFAULT_STUDY_ACTIVITY_TYPES]);
  }
});
test("activity preference storage failures are non-fatal and explicit", () => {
  const broken = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("quota"); } };
  assert.deepEqual(loadStudyActivityTypes(broken), [...DEFAULT_STUDY_ACTIVITY_TYPES]);
  assert.equal(saveStudyActivityTypes(["problem"], broken).success, false);
  assert.equal(saveStudyActivityTypes(["problem"], null).reason, "storage_unavailable");
});

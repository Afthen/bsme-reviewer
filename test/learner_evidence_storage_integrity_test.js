import test from "node:test";
import assert from "node:assert/strict";
import {
  STORAGE_KEY_MASTERY_REPLICAS,
  STORAGE_KEY_MASTERY_VECTOR,
  STORAGE_KEY_UNIT_CONVERSION_REPLICAS
} from "../src/mastery/storage.js";
import {
  exportMasteryJSON,
  getLearnerEvidenceStorageIssues,
  getMasteryStorageIssue,
  importMasteryJSON,
  loadMastery,
  recordAttempt,
  hasPersistedMasteryEvent,
  saveMastery
} from "../src/mastery/engine.js";
import {
  getUnitConversionMasteryStorageIssue,
  loadUnitConversionMastery,
  recordUnitConversionAttempt
} from "../src/mastery/unit_conversion.js";

function installStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  const writes = [];
  const storage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { writes.push(key); values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    clear() { values.clear(); }
  };
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
  return {
    values,
    writes,
    restore() {
      if (previous) Object.defineProperty(globalThis, "localStorage", previous);
      else delete globalThis.localStorage;
    }
  };
}

test("malformed formula mastery replicas are preserved and all formula evidence writes fail closed", () => {
  const raw = "{malformed-formula-replicas";
  const fixture = installStorage({ [STORAGE_KEY_MASTERY_REPLICAS]: raw });
  try {
    loadMastery();
    assert.ok(getMasteryStorageIssue()?.includes("formula mastery history"));
    assert.equal(recordAttempt({ id: "power-identity" }, true), false);
    saveMastery();
    assert.throws(() => exportMasteryJSON(), /integrity validation/);
    const imported = importMasteryJSON("{}");
    assert.equal(imported.success, false);
    assert.ok(imported.reason.includes("integrity validation"));
    assert.equal(fixture.values.get(STORAGE_KEY_MASTERY_REPLICAS), raw);
    assert.ok(getLearnerEvidenceStorageIssues().some(issue => issue.includes("formula mastery history")));
  } finally {
    fixture.restore();
  }
});

test("schema-invalid formula mastery replicas are preserved rather than replaced with an empty ledger", () => {
  const raw = JSON.stringify({ "bad-shard": { revision: -1, records: {} } });
  const fixture = installStorage({ [STORAGE_KEY_MASTERY_REPLICAS]: raw });
  try {
    loadMastery();
    saveMastery();
    assert.ok(getMasteryStorageIssue()?.includes("formula mastery history"));
    assert.equal(fixture.values.get(STORAGE_KEY_MASTERY_REPLICAS), raw);
  } finally {
    fixture.restore();
  }
});

test("invalid work-vector cache is preserved while formula records remain the reconstruction source", () => {
  const raw = "not-a-work-vector";
  const fixture = installStorage({ [STORAGE_KEY_MASTERY_VECTOR]: raw });
  try {
    loadMastery();
    saveMastery();
    assert.ok(getMasteryStorageIssue()?.includes("work-vector data"));
    assert.equal(fixture.values.get(STORAGE_KEY_MASTERY_VECTOR), raw);
  } finally {
    fixture.restore();
  }
});

test("schema-invalid unit-conversion event history is preserved and blocks attempts", () => {
  const raw = JSON.stringify({ "bad-device": { revision: -1, skills: {} } });
  const fixture = installStorage({ [STORAGE_KEY_UNIT_CONVERSION_REPLICAS]: raw });
  try {
    assert.deepEqual(loadUnitConversionMastery(), {});
    assert.ok(getUnitConversionMasteryStorageIssue()?.includes("unit-conversion event history"));
    assert.equal(recordUnitConversionAttempt("length", true), false);
    assert.equal(fixture.values.get(STORAGE_KEY_UNIT_CONVERSION_REPLICAS), raw);
    assert.ok(getLearnerEvidenceStorageIssues().some(issue => issue.includes("unit-conversion event history")));
  } finally {
    fixture.restore();
  }
});

test("malformed unit-conversion event history is not overwritten by projection rebuild", () => {
  const raw = "{malformed-unit-conversion";
  const fixture = installStorage({ [STORAGE_KEY_UNIT_CONVERSION_REPLICAS]: raw });
  try {
    loadUnitConversionMastery();
    assert.equal(fixture.values.get(STORAGE_KEY_UNIT_CONVERSION_REPLICAS), raw);
    assert.ok(getUnitConversionMasteryStorageIssue());
    assert.equal(recordUnitConversionAttempt("length", false), false);
    assert.equal(fixture.values.get(STORAGE_KEY_UNIT_CONVERSION_REPLICAS), raw);
  } finally {
    fixture.restore();
  }
});


test("problem measurement events are acknowledged only when present in the persisted authoritative replica ledger", () => {
  const fixture = installStorage();
  try {
    loadMastery();
    const target = { id: "evidence-persistence-fixture", baseFormula: "P = F / A" };
    const eventId = "problem-measurement:fixture:1";
    assert.equal(recordAttempt(target, true, null, { eventId }), true);
    assert.equal(hasPersistedMasteryEvent(target, eventId), true);
    assert.equal(recordAttempt(target, true, null, { eventId }), false);
    assert.equal(hasPersistedMasteryEvent(target, eventId), true);

    const raw = "{malformed-authoritative-replica";
    fixture.values.set(STORAGE_KEY_MASTERY_REPLICAS, raw);
    assert.equal(hasPersistedMasteryEvent(target, eventId), false);
    assert.equal(recordAttempt(target, true, null, { eventId: "problem-measurement:fixture:2" }), false);
    assert.equal(fixture.values.get(STORAGE_KEY_MASTERY_REPLICAS), raw);
  } finally {
    fixture.restore();
  }
});

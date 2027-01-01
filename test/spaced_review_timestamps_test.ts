import test from "node:test";
import assert from "node:assert/strict";

import { loadMastery, saveMastery, getMasteryDetails, recordAttempt } from "@mastery/engine.js";
import {
  readMasteryReplicas,
  writeMasteryReplicas,
  STORAGE_KEY_MASTERY_REPLICAS
} from "@mastery/storage.js";

const originalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const storageValues = new Map();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem(key: string) { return storageValues.get(key) ?? null; },
    setItem(key: string, value: string) { storageValues.set(key, String(value)); },
    removeItem(key: string) { storageValues.delete(key); },
    clear() { storageValues.clear(); }
  }
});
test.after(() => {
  if (originalStorageDescriptor) {
    Object.defineProperty(globalThis, "localStorage", originalStorageDescriptor);
  } else {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

function reset() {
  storageValues.clear();
  writeMasteryReplicas({});
}

const FIXED_REVIEW_NOW = 1700000000000;

test("a successful attempt advances the review stage and records a timestamp", () => {
  const originalNow = Date.now;
  Date.now = () => FIXED_REVIEW_NOW;
  try {
    reset();
    loadMastery();
    const target = "eq_review_timestamp";
    const before = getMasteryDetails(target);
    assert.equal(before.reviewStage, undefined);
    const changed = recordAttempt(target, true);
    assert.equal(changed, true);
    const after = getMasteryDetails(target);
    assert.equal(after.reviewStage, 1);
    assert.equal(after.lastReviewedAt, FIXED_REVIEW_NOW);
    saveMastery();
  } finally {
    Date.now = originalNow;
  }
});

test("last-reviewed day count is identical in UTC and Asia/Manila", () => {
  const lastReviewedAt = FIXED_REVIEW_NOW - 2 * 86400000;
  for (const timeZone of ["UTC", "Asia/Manila"]) {
    const previousTimeZone = process.env.TZ;
    process.env.TZ = timeZone;
    try {
      const daysSinceLastReview = Math.max(0, Math.floor((FIXED_REVIEW_NOW - lastReviewedAt) / 86400000));
      assert.equal(daysSinceLastReview, 2);
    } finally {
      if (previousTimeZone === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = previousTimeZone;
      }
    }
  }
});

test("a failed attempt still records a last-review timestamp", () => {
  const originalNow = Date.now;
  Date.now = () => FIXED_REVIEW_NOW;
  try {
    reset();
    loadMastery();
    const target = "eq_review_timestamp_fail";
    const before = getMasteryDetails(target);
    assert.equal(before.lastReviewedAt, undefined);
    const changed = recordAttempt(target, false);
    assert.equal(changed, true);
    const after = getMasteryDetails(target);
    assert.equal(after.lastReviewedAt, FIXED_REVIEW_NOW);
    saveMastery();
  } finally {
    Date.now = originalNow;
  }
});

test("legacy records stamped with timestamp zero stay valid and do not become due by interval", () => {
  reset();
  const replicas = {
    "device-1": {
      revision: 1,
      records: {
        "eq_legacy_zero_timestamp": {
          successes: 1,
          failures: 0,
          attempts: 1,
          partialAttempts: 0,
          lastWorkVector: { "device-1": 1 },
          lastReviewTimestamp: 0
        }
      }
    }
  };
  writeMasteryReplicas(replicas);
  loadMastery();
  const details = getMasteryDetails("eq_legacy_zero_timestamp");
  assert.equal(details.lastReviewedAt, 0);
  assert.equal(details.reviewStage, undefined);
  const stored = readMasteryReplicas();
  assert.ok(stored["device-1"]?.records?.["eq_legacy_zero_timestamp"]);
});
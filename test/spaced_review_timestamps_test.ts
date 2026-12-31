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

test("a successful attempt advances the review stage and records a timestamp", () => {
  reset();
  loadMastery();
  const target = "eq_review_timestamp";
  const before = getMasteryDetails(target);
  assert.equal(before.reviewStage, undefined);
  const changed = recordAttempt(target, true);
  assert.equal(changed, true);
  const after = getMasteryDetails(target);
  assert.equal(after.reviewStage, 1);
  assert.equal(typeof after.lastReviewedAt, "number");
  assert.ok((after.lastReviewedAt as number) > 0);
  saveMastery();
});

test("records without a timestamp stay valid and do not become due by interval", () => {
  reset();
  const replicas = {
    "device-1": {
      revision: 1,
      records: {
        "eq_no_timestamp": {
          successes: 1,
          failures: 0,
          attempts: 1,
          partialAttempts: 0,
          lastWorkVector: { "device-1": 1 }
        }
      }
    }
  };
  writeMasteryReplicas(replicas);
  loadMastery();
  const details = getMasteryDetails("eq_no_timestamp");
  assert.equal(details.lastReviewedAt, undefined);
  assert.equal(details.reviewStage, undefined);
  const stored = readMasteryReplicas();
  assert.ok(stored["device-1"]?.records?.["eq_no_timestamp"]);
});
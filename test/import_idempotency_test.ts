import test from "node:test";
import assert from "node:assert/strict";
import { loadMastery, exportMasteryJSON, importMasteryJSON } from "@mastery/engine.js";
import { readMasteryReplicas } from "@mastery/storage.js";

const originalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const storageValues = new Map();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem(key) { return storageValues.get(key) ?? null; },
    setItem(key, value) { storageValues.set(key, String(value)); },
    removeItem(key) { storageValues.delete(key); },
    clear() { storageValues.clear(); }
  }
});

test("importing the same payload twice does not double-count progress", () => {
  storageValues.clear();
  loadMastery();
  const payload = exportMasteryJSON();
  const first = importMasteryJSON(payload);
  const afterFirst = JSON.stringify(readMasteryReplicas());
  const second = importMasteryJSON(payload);
  const afterSecond = JSON.stringify(readMasteryReplicas());
  assert.equal(first.success, true);
  assert.equal(second.success, true);
  // Second import must not change the replica state (no double counting).
  assert.equal(afterSecond, afterFirst);
});
EOF
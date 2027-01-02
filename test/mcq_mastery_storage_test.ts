import test from "node:test";
import { spawnSync } from "node:child_process";
import {
  loadMastery, saveMastery, exportMasteryJSON, importMasteryJSON
} from "@mastery/engine.js";
import assert from "node:assert/strict";
import {
  appendMcqMasteryAttempt,
  STORAGE_KEY_MCQ_REPLICAS,
  STORAGE_KEY_MCQ_MASTERY,
  STORAGE_KEY_MCQ_PROJECTION_SIGNATURE,
  flattenMcqReplicas,
  readMcqMasteryReplicas,
  readMcqMasteryStore,
  writeMcqMasteryReplicas,
  writeMcqMasteryStore
} from "@mastery/storage.js";

const originalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const storageValues = new Map();
const storageWrites = [];
const storageRemovals = [];
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem(key) { return storageValues.get(key) ?? null; },
    setItem(key, value) {
      storageWrites.push(key);
      storageValues.set(key, String(value));
    },
    removeItem(key) {
      storageRemovals.push(key);
      storageValues.delete(key);
    },
    clear() { storageValues.clear(); }
  }
});
test.after(() => {
  if (originalStorageDescriptor) {
    Object.defineProperty(globalThis, "localStorage", originalStorageDescriptor);
  } else {
    delete globalThis.localStorage;
  }
});

function reset() {
  writeMcqMasteryReplicas({});
  writeMcqMasteryStore({});
}

function makeEvent(id, deviceId, revision, causal, success, timestamp) {
  return { id, deviceId, revision, causal, success, timestamp };
}

test("incremental MCQ projection remains identical to a full replica flatten", () => {
  reset();
  appendMcqMasteryAttempt("bank", "q1", true);

  const replicas = readMcqMasteryReplicas();
  replicas["replica-device"] = {
    revision: 3,
    questions: {
      "bank::q1": {
        seenBase: 2,
        events: [
          makeEvent("replica-device:1", "replica-device", 1, {}, false, 10),
          makeEvent("replica-device:2", "replica-device", 2, { "replica-device": 1 }, true, 11)
        ]
      },
      "bank::q2": {
        seenBase: 1,
        events: [
          makeEvent("replica-device:3", "replica-device", 3, { "replica-device": 2 }, true, 12)
        ]
      }
    }
  };
  writeMcqMasteryReplicas(replicas);
  writeMcqMasteryStore(flattenMcqReplicas(replicas));

  // First append after an external replica update performs a complete rebuild.
  appendMcqMasteryAttempt("bank", "q2", false);
  assert.deepEqual(readMcqMasteryStore(), flattenMcqReplicas(readMcqMasteryReplicas()));

  // The next append can project only q1; all other keys must remain equivalent.
  appendMcqMasteryAttempt("bank", "q1", false);
  const currentReplicas = readMcqMasteryReplicas();
  assert.deepEqual(readMcqMasteryStore(), flattenMcqReplicas(currentReplicas));
  assert.equal(readMcqMasteryStore()["bank::q1"].seen, 6);
  assert.equal(readMcqMasteryStore()["bank::q2"].seen, 3);
});

test("external replica writes invalidate the incremental projection checkpoint", () => {
  reset();
  appendMcqMasteryAttempt("bank", "q1", true);
  const replicas = readMcqMasteryReplicas();
  replicas["second-device"] = {
    revision: 1,
    questions: {
      "bank::q2": {
        seenBase: 0,
        events: [makeEvent("second-device:1", "second-device", 1, {}, true, 20)]
      }
    }
  };
  writeMcqMasteryReplicas(replicas);
  assert.equal(storageValues.has(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE), false);

  appendMcqMasteryAttempt("bank", "q3", false);
  assert.deepEqual(readMcqMasteryStore(), flattenMcqReplicas(readMcqMasteryReplicas()));
  assert.ok(storageValues.get(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE));
});

test("writing or clearing the flat projection invalidates its replica checkpoint", () => {
  reset();
  appendMcqMasteryAttempt("bank", "q1", true);
  writeMcqMasteryStore({});
  assert.equal(storageValues.has(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE), false);
  appendMcqMasteryAttempt("bank", "q2", false);

  assert.deepEqual(readMcqMasteryStore(), flattenMcqReplicas(readMcqMasteryReplicas()));
  assert.deepEqual(Object.keys(readMcqMasteryStore()).sort(), ["bank::q1", "bank::q2"]);
});

test("formula mastery saves do not rewrite or invalidate MCQ projection state", () => {
  reset();
  loadMastery();
  assert.ok(storageValues.get(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE));
  appendMcqMasteryAttempt("bank", "q1", true);
  const beforeReplicas = readMcqMasteryReplicas();
  const beforeProjection = readMcqMasteryStore();
  const beforeCheckpoint = storageValues.get(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE);

  storageWrites.length = 0;
  storageRemovals.length = 0;
  saveMastery();

  assert.deepEqual(storageWrites.filter(key =>
    key === STORAGE_KEY_MCQ_REPLICAS || key === STORAGE_KEY_MCQ_MASTERY
  ), []);
  assert.deepEqual(storageRemovals.filter(key => key.startsWith("me_mcq_")), []);
  assert.equal(storageValues.get(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE), beforeCheckpoint);
  assert.deepEqual(readMcqMasteryReplicas(), beforeReplicas);
  assert.deepEqual(readMcqMasteryStore(), beforeProjection);

  appendMcqMasteryAttempt("bank", "q1", false);
  assert.deepEqual(readMcqMasteryStore(), flattenMcqReplicas(readMcqMasteryReplicas()));
});

test("mastery import explicitly persists merged MCQ replicas and projection", () => {
  reset();
  loadMastery();
  const payload = JSON.parse(exportMasteryJSON());
  payload.mcqReplicas = {
    "import-device": {
      revision: 1,
      questions: {
        "bank::imported-question": {
          seenBase: 2,
          events: [
            makeEvent("import-device:1", "import-device", 1, {}, true, 1)
          ]
        }
      }
    }
  };

  const result = importMasteryJSON(JSON.stringify(payload));
  assert.equal(result.success, true);
  assert.deepEqual(
    readMcqMasteryReplicas()["import-device"],
    payload.mcqReplicas["import-device"]
  );
  assert.deepEqual(readMcqMasteryStore(), flattenMcqReplicas(readMcqMasteryReplicas()));
});

test("mastery import merges new MCQ records into an already-present device shard", () => {
  reset();
  loadMastery();
  appendMcqMasteryAttempt("bank", "q1", true);
  const deviceId = storageValues.get("me_mastery_device_v5");
  const payload = JSON.parse(exportMasteryJSON());
  const localShard = readMcqMasteryReplicas()[deviceId];
  const nextRevision = localShard.revision + 1;
  payload.mcqReplicas[deviceId] = {
    revision: nextRevision,
    questions: {
      "bank::q2": {
        seenBase: 1,
        events: [
          makeEvent(`${deviceId}:${nextRevision}`, deviceId, nextRevision, {}, false, 50)
        ]
      }
    }
  };

  const result = importMasteryJSON(JSON.stringify(payload));
  assert.equal(result.success, true);
  const mergedShard = readMcqMasteryReplicas()[deviceId];
  assert.deepEqual(Object.keys(mergedShard.questions).sort(), ["bank::q1", "bank::q2"]);
  assert.equal(mergedShard.revision, nextRevision);
  assert.deepEqual(readMcqMasteryStore(), flattenMcqReplicas(readMcqMasteryReplicas()));
});

test("synthetic mastery history benchmark reports growth while preserving projection semantics", () => {
  const result = spawnSync(
    process.execPath,
    ["--import", "./scripts/ci/alias_loader.mjs", "scripts/benchmarks/benchmark_mastery_history.js"],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        BENCH_HISTORY_SIZES: "25,50",
        BENCH_HISTORY_REPETITIONS: "2"
      },
      timeout: 30000,
      maxBuffer: 2 * 1024 * 1024
    }
  );
  assert.equal(result.status, 0, result.stderr || "benchmark process failed");
  const report = JSON.parse(result.stdout);
  assert.equal(report.benchmark, "synthetic-mastery-history-growth");
  assert.equal(report.synthetic, true);
  assert.deepEqual(report.rows.map(row => row.events_per_ledger), [25, 50]);
  for (const row of report.rows) {
    assert.ok(row.mcq_serialized_bytes > 0);
    assert.ok(row.unit_conversion_serialized_bytes > 0);
    assert.equal(row.mcq_projection.samples, 2);
    assert.equal(row.unit_conversion_projection.samples, 2);
    assert.equal(row.combined_serialization.samples, 2);
  }
});


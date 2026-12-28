import test from "node:test";
import { spawnSync } from "node:child_process";
import {
  loadMastery, saveMastery, exportMasteryJSON, importMasteryJSON
} from "../src/mastery/engine.js";
import assert from "node:assert/strict";
import {
  appendMcqMasteryAttempt,
  STORAGE_KEY_MCQ_REPLICAS,
  STORAGE_KEY_MCQ_MASTERY,
  STORAGE_KEY_MCQ_PROJECTION_SIGNATURE,
  flattenMcqReplicas,
  validateMcqReplicas,
  readMcqMasteryReplicas,
  getMcqMasteryReplicaStorageIssue,
  getMcqEventProvenance,
  validateMcqAttemptProvenance,
  readMcqMasteryStore,
  writeMcqMasteryReplicas,
  writeMcqMasteryStore
} from "../src/mastery/storage.js";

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

test("synthetic mastery history benchmark reports growth while preserving projection semantics", () => {
  const result = spawnSync(
    process.execPath,
    ["scripts/benchmark_mastery_history.js"],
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


test("MCQ mastery attempts deduplicate a replayed external event", () => {
  reset();
  assert.equal(appendMcqMasteryAttempt("bank", "q1", true, "study-1::activity-1::bank::q1"), true);
  assert.equal(appendMcqMasteryAttempt("bank", "q1", true, "study-1::activity-1::bank::q1"), true,
    "An exact replay is an idempotent success, not a failed attempt.");
  assert.equal(appendMcqMasteryAttempt("bank", "q1", false, "study-1::activity-1::bank::q1"), false);
  assert.deepEqual(readMcqMasteryStore()["bank::q1"], { attempts: [true], seen: 1 });
});

test("flattening deduplicates the same external MCQ event across device replicas", () => {
  const eventA = { ...makeEvent("device-a:1", "device-a", 1, {}, true, 10), externalEventId: "attempt-1" };
  const eventB = { ...makeEvent("device-b:1", "device-b", 1, {}, true, 11), externalEventId: "attempt-1" };
  const flattened = flattenMcqReplicas({
    "device-a": { revision: 1, questions: { "bank::q1": { seenBase: 0, events: [eventA] } } },
    "device-b": { revision: 1, questions: { "bank::q1": { seenBase: 0, events: [eventB] } } }
  });
  assert.deepEqual(flattened["bank::q1"], { attempts: [true], seen: 1 });
});

test("MCQ replica validation rejects empty external event identities", () => {
  assert.equal(validateMcqReplicas({
    device: { revision: 1, questions: { "bank::q1": { seenBase: 0, events: [
      { ...makeEvent("device:1", "device", 1, {}, true, 10), externalEventId: " " }
    ] } } }
  }), false);
});


test("MCQ replica validation rejects conflicting outcomes for one external event identity", () => {
  const eventA = { ...makeEvent("device-a:1", "device-a", 1, {}, true, 10), externalEventId: "attempt-conflict" };
  const eventB = { ...makeEvent("device-b:1", "device-b", 1, {}, false, 11), externalEventId: "attempt-conflict" };
  const replicas = {
    "device-a": { revision: 1, questions: { "bank::q1": { seenBase: 0, events: [eventA] } } },
    "device-b": { revision: 1, questions: { "bank::q1": { seenBase: 0, events: [eventB] } } }
  };
  assert.equal(validateMcqReplicas(replicas), false);
  assert.throws(() => flattenMcqReplicas(replicas), /Invalid MCQ mastery replica snapshot/);
  assert.throws(() => writeMcqMasteryReplicas(replicas), /Invalid MCQ mastery replica snapshot/);
});

test("MCQ replica validation rejects external event identity reuse across questions", () => {
  const eventA = { ...makeEvent("device-a:1", "device-a", 1, {}, true, 10), externalEventId: "attempt-reused" };
  const eventB = { ...makeEvent("device-b:1", "device-b", 1, {}, true, 11), externalEventId: "attempt-reused" };
  const replicas = {
    "device-a": { revision: 1, questions: { "bank::q1": { seenBase: 0, events: [eventA] } } },
    "device-b": { revision: 1, questions: { "bank::q2": { seenBase: 0, events: [eventB] } } }
  };
  assert.equal(validateMcqReplicas(replicas), false);
  assert.throws(() => flattenMcqReplicas(replicas), /Invalid MCQ mastery replica snapshot/);
});


test("invalid persisted MCQ replica snapshots are preserved and block lossy operations", () => {
  reset();
  loadMastery();
  const validBackup = exportMasteryJSON();

  const eventA = {
    ...makeEvent("device-a:1", "device-a", 1, {}, true, 10),
    externalEventId: "reused-event"
  };
  const eventB = {
    ...makeEvent("device-b:1", "device-b", 1, {}, false, 11),
    externalEventId: "reused-event"
  };
  const invalidSnapshot = {
    "device-a": {
      revision: 1,
      questions: { "bank::q1": { seenBase: 0, events: [eventA] } }
    },
    "device-b": {
      revision: 1,
      questions: { "bank::q2": { seenBase: 0, events: [eventB] } }
    }
  };
  const rawSnapshot = JSON.stringify(invalidSnapshot);
  const flatProjection = {
    "legacy-bank::q3": { attempts: [true, false], seen: 7 }
  };
  const rawProjection = JSON.stringify(flatProjection);
  storageValues.set(STORAGE_KEY_MCQ_REPLICAS, rawSnapshot);
  storageValues.set(STORAGE_KEY_MCQ_MASTERY, rawProjection);
  storageWrites.length = 0;
  storageRemovals.length = 0;

  loadMastery();
  assert.equal(storageValues.get(STORAGE_KEY_MCQ_REPLICAS), rawSnapshot);
  assert.equal(storageValues.get(STORAGE_KEY_MCQ_MASTERY), rawProjection);
  assert.deepEqual(storageWrites.filter(key =>
    key === STORAGE_KEY_MCQ_REPLICAS || key === STORAGE_KEY_MCQ_MASTERY
  ), []);
  assert.deepEqual(storageRemovals.filter(key => key.startsWith("me_mcq_")), []);
  assert.ok(getMcqMasteryReplicaStorageIssue());
  assert.throws(() => readMcqMasteryReplicas(), /integrity validation/);

  storageWrites.length = 0;
  storageRemovals.length = 0;
  assert.equal(appendMcqMasteryAttempt("bank", "q4", true), false);
  assert.equal(storageValues.get(STORAGE_KEY_MCQ_REPLICAS), rawSnapshot);
  assert.equal(storageValues.get(STORAGE_KEY_MCQ_MASTERY), rawProjection);
  assert.deepEqual(storageWrites.filter(key =>
    key === STORAGE_KEY_MCQ_REPLICAS || key === STORAGE_KEY_MCQ_MASTERY
  ), []);
  assert.deepEqual(storageRemovals.filter(key => key.startsWith("me_mcq_")), []);

  assert.throws(() => exportMasteryJSON(), /integrity validation/);
  const importResult = importMasteryJSON(validBackup);
  assert.equal(importResult.success, false);
  if (!importResult.success) assert.match(importResult.reason, /integrity validation/);
  assert.equal(storageValues.get(STORAGE_KEY_MCQ_REPLICAS), rawSnapshot);
  assert.equal(storageValues.get(STORAGE_KEY_MCQ_MASTERY), rawProjection);
});


test("MCQ attempt provenance is explicit and legacy events remain unknown", () => {
  reset();
  loadMastery();
  const provenance = {
    mode: "study",
    inAppAssistance: "none",
    retrievalTiming: "unclassified",
    assessmentIntegrity: "unvalidated",
    scoringBasis: "authored-key"
  };
  assert.equal(validateMcqAttemptProvenance(provenance), true);
  assert.equal(appendMcqMasteryAttempt("bank", "q-provenance", true, "attempt-provenance-1", provenance), true);

  const replicas = readMcqMasteryReplicas();
  const event = Object.values(replicas)
    .flatMap(shard => Object.values(shard.questions))
    .flatMap(record => record.events)
    .find(candidate => candidate.externalEventId === "attempt-provenance-1");
  assert.ok(event);
  assert.deepEqual(event.provenance, provenance);
  assert.deepEqual(getMcqEventProvenance(event), provenance);

  const legacyEvent = { id: "legacy:1", success: true, timestamp: 1 };
  assert.equal(validateMcqReplicas({
    legacy: { revision: 1, questions: { "bank::legacy": { events: [legacyEvent] } } }
  }), true);
  assert.deepEqual(getMcqEventProvenance(legacyEvent), {
    mode: "unknown",
    inAppAssistance: "unknown",
    retrievalTiming: "unknown",
    assessmentIntegrity: "unknown",
    scoringBasis: "unknown"
  });

  const exported = JSON.parse(exportMasteryJSON());
  assert.equal(exported.version, 7, "additive provenance must not change the supported export version");
  const exportedEvent = Object.values(exported.mcqReplicas)
    .flatMap(shard => Object.values(shard.questions))
    .flatMap(record => record.events)
    .find(candidate => candidate.externalEventId === "attempt-provenance-1");
  assert.deepEqual(exportedEvent.provenance, provenance);
});

test("MCQ external event identity rejects conflicting provenance but permits legacy enrichment", () => {
  const study = {
    mode: "study",
    inAppAssistance: "none",
    retrievalTiming: "unclassified",
    assessmentIntegrity: "unvalidated",
    scoringBasis: "authored-key"
  };
  const exam = { ...study, mode: "exam" };
  const event = (id, provenance) => ({
    id, success: true, timestamp: 10, externalEventId: "shared-external-event",
    ...(provenance ? { provenance } : {})
  });
  const conflicting = {
    deviceA: { revision: 1, questions: { "bank::q1": { events: [event("a:1", study)] } } },
    deviceB: { revision: 1, questions: { "bank::q1": { events: [event("b:1", exam)] } } }
  };
  assert.equal(validateMcqReplicas(conflicting), false);

  const legacyAndKnown = {
    deviceA: { revision: 1, questions: { "bank::q1": { events: [event("a:1", undefined)] } } },
    deviceB: { revision: 1, questions: { "bank::q1": { events: [event("b:1", study)] } } }
  };
  assert.equal(validateMcqReplicas(legacyAndKnown), true);
  assert.equal(validateMcqAttemptProvenance({ ...study, assessmentIntegrity: "validated" }), false);
});

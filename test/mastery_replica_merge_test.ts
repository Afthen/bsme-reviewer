import test from "node:test";
import assert from "node:assert/strict";
import {
  flattenUnitConversionReplicas,
  mergeMasteryReplicasByTimestamp,
  mergeReplicaSnapshots,
  mergeUnitConversionReplicas,
  parseMasteryPayload
} from "@mastery/storage.js";

test("replica merge keeps newest record per key and both device shards", () => {
  const current = {
    devA: { revision: 1, records: { x: { successes: 1, failures: 0, attempts: 1, partialAttempts: 0, lastWorkVector: {}, lastReviewTimestamp: 10 } as any } }
  };
  const incoming = {
    devA: { revision: 2, records: { x: { successes: 2, failures: 0, attempts: 2, partialAttempts: 0, lastWorkVector: {}, lastReviewTimestamp: 20 } as any } },
    devB: { revision: 1, records: { y: { successes: 1, failures: 0, attempts: 1, partialAttempts: 0, lastWorkVector: {}, lastReviewTimestamp: 5 } as any } }
  };
  const r = mergeMasteryReplicasByTimestamp(current, incoming);
  assert.equal(r.success, true);
  assert.equal(r.value!.devA.records.x.successes, 2);
  assert.ok(r.value!.devB, "device B shard retained");
});

test("replica merge is idempotent on repeat import", () => {
  const shard = { revision: 1, records: { x: { successes: 1, failures: 0, attempts: 1, partialAttempts: 0, lastWorkVector: {}, lastReviewTimestamp: 10 } as any } };
  const r1 = mergeMasteryReplicasByTimestamp({}, { devA: shard });
  const r2 = mergeMasteryReplicasByTimestamp(r1.value!, { devA: shard });
  assert.deepEqual(r1.value, r2.value);
});

test("older record does not overwrite newer", () => {
  const current = { devA: { revision: 1, records: { x: { successes: 5, failures: 0, attempts: 5, partialAttempts: 0, lastWorkVector: {}, lastReviewTimestamp: 20 } as any } } };
  const incoming = { devA: { revision: 2, records: { x: { successes: 1, failures: 0, attempts: 1, partialAttempts: 0, lastWorkVector: {}, lastReviewTimestamp: 10 } as any } } };
  const r = mergeMasteryReplicasByTimestamp(current, incoming);
  assert.equal(r.value!.devA.records.x.successes, 5);
});

function unitConversionEvent(deviceId, revision, timestamp, success = true) {
  return {
    id: `${deviceId}:${revision}`,
    deviceId,
    revision,
    causal: {},
    externalEventId: `${deviceId}:${revision}`,
    success,
    timestamp
  };
}

test("MCQ snapshot merge keeps records from both revisions of one device shard", () => {
  const current = {
    devA: {
      revision: 1,
      questions: {
        "bank::q1": {
          events: [{ id: "devA:1", deviceId: "devA", revision: 1, causal: {}, success: true, timestamp: 10 }]
        }
      }
    }
  };
  const incoming = {
    devA: {
      revision: 2,
      questions: {
        "bank::q2": {
          events: [{ id: "devA:2", deviceId: "devA", revision: 2, causal: { devA: 1 }, success: false, timestamp: 20 }]
        }
      }
    }
  };
  const merged = mergeReplicaSnapshots(current, incoming);
  assert.equal(merged.success, true);
  assert.deepEqual(Object.keys(merged.value!.devA.questions).sort(), ["bank::q1", "bank::q2"]);
  assert.equal(merged.value!.devA.revision, 2);
});

test("equal-revision differing MCQ shards merge instead of rejecting", () => {
  const current = {
    devA: {
      revision: 1,
      questions: { "bank::q1": { events: [{ id: "devA:1", success: true, timestamp: 10 }] } }
    }
  };
  const incoming = {
    devA: {
      revision: 1,
      questions: { "bank::q2": { events: [{ id: "devA:1b", success: false, timestamp: 11 }] } }
    }
  };
  const merged = mergeReplicaSnapshots(current, incoming);
  assert.equal(merged.success, true);
  assert.deepEqual(Object.keys(merged.value!.devA.questions).sort(), ["bank::q1", "bank::q2"]);
});

test("unit-conversion snapshot merge keeps skills from both revisions of one device shard", () => {
  const current = {
    devA: { revision: 1, skills: { length: { events: [unitConversionEvent("devA", 1, 10)] } } }
  };
  const incoming = {
    devA: { revision: 2, skills: { mass: { events: [unitConversionEvent("devA", 2, 20, false)] } } }
  };
  const result = mergeUnitConversionReplicas(current, incoming);
  assert.equal(result.success, true);
  assert.deepEqual(Object.keys(result.value!.devA.skills).sort(), ["length", "mass"]);
  assert.equal(result.value!.devA.revision, 2);
  const flat = flattenUnitConversionReplicas(result.value!);
  assert.equal(flat.length?.attempts, 1);
  assert.equal(flat.mass?.attempts, 1);
});

test("unit-conversion flatten uses null for a record with no attempts", () => {
  const flat = flattenUnitConversionReplicas({
    devA: { revision: 1, skills: { length: { events: [] } } }
  });
  assert.equal(flat.length?.attempts, 0);
  assert.equal(flat.length?.lastAttemptAt, null);
});

test("parseMasteryPayload rejects a legacy record that lacks lastReviewTimestamp", () => {
  const parsed = parseMasteryPayload(JSON.stringify({
    version: 5,
    deviceId: "device-test-00000001",
    masteryReplicas: {
      "device-test-00000001": {
        revision: 1,
        records: {
          eq_legacy: { successes: 1, failures: 0, attempts: 1, partialAttempts: 0, lastWorkVector: {} }
        }
      }
    },
    masteryWorkVector: {},
    mcqReplicas: {}
  }));
  assert.equal(parsed.success, false);
  if (!parsed.success) assert.match(parsed.reason, /lastReviewTimestamp/);
});
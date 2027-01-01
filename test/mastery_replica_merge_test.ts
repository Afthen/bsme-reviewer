import test from "node:test";
import assert from "node:assert/strict";
import { mergeMasteryReplicasByTimestamp } from "@mastery/storage.js";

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
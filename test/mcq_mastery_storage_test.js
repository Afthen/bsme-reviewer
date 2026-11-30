import test from "node:test";
import assert from "node:assert/strict";
import {
  appendMcqMasteryAttempt,
  flattenMcqReplicas,
  readMcqMasteryReplicas,
  readMcqMasteryStore,
  writeMcqMasteryReplicas,
  writeMcqMasteryStore
} from "../src/mastery/storage.js";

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
  assert.equal(readMcqMasteryStore()["bank::q1"].seen, 5);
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

  appendMcqMasteryAttempt("bank", "q3", false);
  assert.deepEqual(readMcqMasteryStore(), flattenMcqReplicas(readMcqMasteryReplicas()));
});

test("writing or clearing the flat projection invalidates its replica checkpoint", () => {
  reset();
  appendMcqMasteryAttempt("bank", "q1", true);
  writeMcqMasteryStore({});
  appendMcqMasteryAttempt("bank", "q2", false);

  assert.deepEqual(readMcqMasteryStore(), flattenMcqReplicas(readMcqMasteryReplicas()));
  assert.deepEqual(Object.keys(readMcqMasteryStore()).sort(), ["bank::q1", "bank::q2"]);
});

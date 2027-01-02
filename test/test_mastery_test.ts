import test from "node:test";
import assert from "node:assert/strict";
import {
  TEST_MASTERY_MIN_GAP_MS,
  TEST_MASTERY_STORAGE_KEY,
  appendTestResult,
  computeTestMastery,
  createTestResultRecord,
  isPassingTestAttempt,
  loadTestRecords,
  normalizeTestRecords,
  saveTestRecords
} from "@core/mastery/test_mastery.js";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem(key: string) { return data.has(key) ? data.get(key) : null; },
    setItem(key: string, value: string) { data.set(key, value); }
  };
}

test("a passing Test needs 10 to 20 questions and at least 80 percent correct", () => {
  assert.equal(isPassingTestAttempt(8, 10), true);
  assert.equal(isPassingTestAttempt(7, 10), false);
  assert.equal(isPassingTestAttempt(9, 10), true);
  assert.equal(isPassingTestAttempt(16, 20), true);
  assert.equal(isPassingTestAttempt(15, 20), false);
  assert.equal(isPassingTestAttempt(5, 5), false);
  assert.equal(isPassingTestAttempt(21, 25), false);
  assert.equal(isPassingTestAttempt(21, 21), false);
});

test("Test records are validated, deduplicated by session and saved locally", () => {
  const storage = memoryStorage();
  const first = appendTestResult({
    sessionId: "session-1",
    topicIds: ["torsion", "torsion"],
    correct: 8,
    total: 10,
    completedAt: 1_000
  }, storage);
  assert.equal(first.success, true);
  assert.equal(first.success && first.added, true);
  assert.equal(first.success && first.record.passed, true);
  assert.deepEqual([...(first.success ? first.record.topicIds : [])], ["torsion"]);

  const duplicate = appendTestResult({
    sessionId: "session-1",
    topicIds: ["torsion"],
    correct: 8,
    total: 10,
    completedAt: 2_000
  }, storage);
  assert.equal(duplicate.success, true);
  assert.equal(duplicate.success && duplicate.added, false);
  assert.equal(loadTestRecords(storage).length, 1);
  assert.equal(JSON.parse(storage.data.get(TEST_MASTERY_STORAGE_KEY) ?? "{}").version, 1);
});

test("invalid stored Test records are dropped and storage failures are reported", () => {
  const raw = {
    version: 1,
    records: [
      { version: 1, id: "bad", sessionId: "bad", topicIds: ["t"], correct: 5, total: 10, score: 0.5, passed: true, completedAt: 10 },
      createTestResultRecord({ sessionId: "ok", topicIds: ["t"], correct: 8, total: 10, completedAt: 10 })
    ]
  };
  const records = normalizeTestRecords(raw);
  assert.equal(records.length, 1);
  assert.equal(records[0]?.sessionId, "ok");
  const failing = {
    getItem() { return null; },
    setItem() { throw new Error("quota"); }
  };
  assert.equal(saveTestRecords(records, failing).success, false);
  const invalid = appendTestResult({ sessionId: "", topicIds: ["t"], correct: 8, total: 10, completedAt: 10 }, memoryStorage());
  assert.equal(invalid.success, false);
});

test("Test mastery needs two passed Tests at least 24 hours apart", () => {
  const storage = memoryStorage();
  appendTestResult({ sessionId: "s1", topicIds: ["torsion"], correct: 8, total: 10, completedAt: 10_000 }, storage);
  let summary = computeTestMastery(loadTestRecords(storage), "torsion");
  assert.equal(summary.passedTests, 1);
  assert.equal(summary.mastered, false);
  assert.equal(summary.nextPassEligibleAt, 10_000 + TEST_MASTERY_MIN_GAP_MS);

  appendTestResult({ sessionId: "s2", topicIds: ["torsion"], correct: 9, total: 10, completedAt: 10_000 + 60_000 }, storage);
  summary = computeTestMastery(loadTestRecords(storage), "torsion");
  assert.equal(summary.passedTests, 2);
  assert.equal(summary.mastered, false);

  appendTestResult({ sessionId: "s3", topicIds: ["torsion"], correct: 8, total: 10, completedAt: 10_000 + TEST_MASTERY_MIN_GAP_MS }, storage);
  summary = computeTestMastery(loadTestRecords(storage), "torsion");
  assert.equal(summary.mastered, true);
  assert.equal(summary.nextPassEligibleAt, null);
  assert.equal(summary.totalTests, 3);
  assert.equal(summary.latestScore, 0.8);

  appendTestResult({ sessionId: "s4", topicIds: ["torsion"], correct: 7, total: 10, completedAt: 10_000 + TEST_MASTERY_MIN_GAP_MS * 2 }, storage);
  summary = computeTestMastery(loadTestRecords(storage), "torsion");
  assert.equal(summary.passedTests, 3);
  assert.equal(summary.mastered, true);
  assert.equal(computeTestMastery(loadTestRecords(storage), "other").mastered, false);
});

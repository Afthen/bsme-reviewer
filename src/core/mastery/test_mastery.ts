import { TEST_QUESTION_MAX, TEST_QUESTION_MIN } from "@core/study/learning_modes.js";

/**
 * Test mastery records belong to local, versioned storage. A topic is mastered
 * after two passed Tests at least 24 hours apart, each at 80 percent or more.
 */
export const TEST_MASTERY_STORAGE_KEY = "bsme.testRecords.v1";
export const TEST_PASS_RATIO = 0.8;
export const TEST_MASTERY_REQUIRED_PASSES = 2;
export const TEST_MASTERY_MIN_GAP_MS = 24 * 60 * 60 * 1000;
export const TEST_RECORD_LIMIT = 1000;

export interface TestResultRecord {
  readonly version: 1;
  readonly id: string;
  readonly sessionId: string;
  readonly topicIds: readonly string[];
  readonly correct: number;
  readonly total: number;
  readonly score: number;
  readonly passed: boolean;
  readonly completedAt: number;
}

export interface TestResultInput {
  readonly sessionId: string;
  readonly topicIds: readonly string[];
  readonly correct: number;
  readonly total: number;
  readonly completedAt: number;
}

export interface TestMasterySummary {
  readonly topicId: string;
  readonly totalTests: number;
  readonly passedTests: number;
  readonly mastered: boolean;
  readonly criterion: number;
  readonly requiredPasses: number;
  readonly requiredGapMs: number;
  readonly earliestPassAt: number | null;
  readonly latestPassAt: number | null;
  readonly nextPassEligibleAt: number | null;
  readonly latestScore: number | null;
}

export interface TestRecordStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type AppendTestResultOutcome =
  | { readonly success: true; readonly record: TestResultRecord; readonly added: boolean }
  | { readonly success: false; readonly reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function storageOrDefault(storage?: TestRecordStorage | null): TestRecordStorage | null | undefined {
  return storage === undefined ? (globalThis as { localStorage?: TestRecordStorage }).localStorage : storage;
}

/** A passing Test has 10 to 20 graded questions and at least 80 percent correct. */
export function isPassingTestAttempt(correct: number, total: number): boolean {
  if (!Number.isFinite(correct) || !Number.isFinite(total)) return false;
  if (!Number.isInteger(total) || total < TEST_QUESTION_MIN || total > TEST_QUESTION_MAX) return false;
  if (correct < 0 || correct > total) return false;
  return correct * 5 >= total * 4;
}

export function normalizeTestTopicIds(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const topics: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || !item.trim()) return null;
    if (!topics.includes(item)) topics.push(item);
  }
  return topics;
}

function normalizeRecord(value: unknown): TestResultRecord | null {
  if (!isRecord(value)) return null;
  if (value.version !== 1) return null;
  if (typeof value.id !== "string" || !value.id.trim()) return null;
  if (typeof value.sessionId !== "string" || !value.sessionId.trim()) return null;
  const topicIds = normalizeTestTopicIds(value.topicIds);
  if (!topicIds) return null;
  const { correct, total, score } = value;
  if (typeof correct !== "number" || !Number.isFinite(correct) || correct < 0) return null;
  if (typeof total !== "number" || !Number.isInteger(total) || total < 1 || total > 10000) return null;
  if (correct > total) return null;
  if (typeof score !== "number" || !Number.isFinite(score) || Math.abs(score - correct / total) > 1e-9) return null;
  if (typeof value.completedAt !== "number" || !Number.isFinite(value.completedAt) || value.completedAt < 0) return null;
  const passed = isPassingTestAttempt(correct, total);
  if (typeof value.passed !== "boolean" || value.passed !== passed) return null;
  return {
    version: 1,
    id: value.id,
    sessionId: value.sessionId,
    topicIds: Object.freeze([...topicIds]),
    correct,
    total,
    score,
    passed,
    completedAt: value.completedAt
  };
}

/** Validate an untrusted persisted value. Invalid entries are dropped. */
export function normalizeTestRecords(value: unknown): TestResultRecord[] {
  const source = isRecord(value) && Array.isArray(value.records) ? value.records : Array.isArray(value) ? value : [];
  const records: TestResultRecord[] = [];
  const seenIds = new Set<string>();
  for (const entry of source) {
    const record = normalizeRecord(entry);
    if (!record || seenIds.has(record.id)) continue;
    seenIds.add(record.id);
    records.push(record);
  }
  return records;
}

export function loadTestRecords(storage?: TestRecordStorage | null): TestResultRecord[] {
  try {
    const raw = storageOrDefault(storage)?.getItem(TEST_MASTERY_STORAGE_KEY);
    if (raw === null || raw === undefined || raw.length === 0) return [];
    return normalizeTestRecords(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveTestRecords(
  records: readonly TestResultRecord[],
  storage?: TestRecordStorage | null
): { readonly success: boolean; readonly reason?: string } {
  const normalized = normalizeTestRecords(records);
  try {
    const target = storageOrDefault(storage);
    if (!target || typeof target.setItem !== "function") return { success: false, reason: "storage_unavailable" };
    target.setItem(TEST_MASTERY_STORAGE_KEY, JSON.stringify({ version: 1, records: normalized }));
    return { success: true };
  } catch (error) {
    return { success: false, reason: error instanceof Error ? error.message : "storage_write_failed" };
  }
}

export function createTestResultRecord(input: TestResultInput): TestResultRecord {
  if (!isRecord(input)) throw new TypeError("A Test result input object is required.");
  const sessionId = input.sessionId;
  if (typeof sessionId !== "string" || !sessionId.trim()) throw new TypeError("A Test result needs a session id.");
  const topicIds = normalizeTestTopicIds(input.topicIds);
  if (!topicIds) throw new TypeError("Test topic ids must be non-empty strings.");
  const { correct, total, completedAt } = input;
  if (typeof correct !== "number" || !Number.isFinite(correct) || correct < 0) {
    throw new RangeError("Test correct count must be a finite non-negative number.");
  }
  if (typeof total !== "number" || !Number.isInteger(total) || total < 1 || total > 10000) {
    throw new RangeError("Test question count must be a positive integer.");
  }
  if (correct > total) throw new RangeError("Test correct count cannot exceed the question count.");
  if (typeof completedAt !== "number" || !Number.isFinite(completedAt) || completedAt < 0) {
    throw new RangeError("Test completion time must be a finite non-negative timestamp.");
  }
  const score = correct / total;
  return {
    version: 1,
    id: sessionId,
    sessionId,
    topicIds: Object.freeze(topicIds),
    correct,
    total,
    score,
    passed: isPassingTestAttempt(correct, total),
    completedAt
  };
}

/** Append one Test result once per session id and return the stored record. */
export function appendTestResult(
  input: TestResultInput,
  storage?: TestRecordStorage | null
): AppendTestResultOutcome {
  let record: TestResultRecord;
  try {
    record = createTestResultRecord(input);
  } catch (error) {
    return { success: false, reason: error instanceof Error ? error.message : "invalid_test_record" };
  }
  const existing = loadTestRecords(storage).find(entry => entry.sessionId === record.sessionId || entry.id === record.id);
  if (existing) return { success: true, record: existing, added: false };
  const records = [...loadTestRecords(storage), record];
  const bounded = records.length > TEST_RECORD_LIMIT ? records.slice(records.length - TEST_RECORD_LIMIT) : records;
  const saved = saveTestRecords(bounded, storage);
  if (!saved.success) return { success: false, reason: saved.reason ?? "storage_write_failed" };
  return { success: true, record, added: true };
}

/** Compute topic Test mastery from local records. */
export function computeTestMastery(
  records: readonly TestResultRecord[],
  topicId: string
): TestMasterySummary {
  const normalized = normalizeTestRecords(records);
  const topicRecords = normalized.filter(record => record.topicIds.includes(topicId));
  const passedRecords = topicRecords
    .filter(record => record.passed && isPassingTestAttempt(record.correct, record.total))
    .slice()
    .sort((left, right) => left.completedAt - right.completedAt);
  const earliest = passedRecords[0]?.completedAt ?? null;
  const latest = passedRecords[passedRecords.length - 1]?.completedAt ?? null;
  const mastered = passedRecords.length >= TEST_MASTERY_REQUIRED_PASSES &&
    earliest !== null && latest !== null &&
    latest - earliest >= TEST_MASTERY_MIN_GAP_MS;
  const latestRecord = topicRecords
    .slice()
    .sort((left, right) => left.completedAt - right.completedAt)
    .at(-1);
  return {
    topicId,
    totalTests: topicRecords.length,
    passedTests: passedRecords.length,
    mastered,
    criterion: TEST_PASS_RATIO,
    requiredPasses: TEST_MASTERY_REQUIRED_PASSES,
    requiredGapMs: TEST_MASTERY_MIN_GAP_MS,
    earliestPassAt: earliest,
    latestPassAt: latest,
    nextPassEligibleAt: mastered || earliest === null ? null : earliest + TEST_MASTERY_MIN_GAP_MS,
    latestScore: latestRecord ? latestRecord.score : null
  };
}

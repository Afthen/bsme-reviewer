import type { MaterialTopic } from "./material.js";
import type {
  AggregateMasteryRecord, AncestorEvidenceInput, DecayedMasteryOptions,
  EvidenceOptions, EvidenceSnapshot, EquationSelectionOptions, LegacyV4Import,
  MasteryDetails, MasteryReplicaMap, MasteryShard, MasteryState, MasteryTarget,
  MasteryTopic, McqReplicaMap, MeasurementMetadata, MeasurementSource,
  MasteryEvidenceRecord, WorkVector
} from "./types.js";
/**
 * src/mastery/engine.js
 * Complexity-derived Beta mastery, discounted evidence, and material-work time.
 *
 * Every attempted concept contributes its intrinsic formula complexity to one
 * cumulative exposure coordinate. Evidence is discounted lazily against it.
 */
import {
  configureMasteryMaterialModel,
  configureMasteryMaterialPool,
  getFormulaComplexity,
  getMasteryMaterialScale,
  resolveMasteryKey,
  isMasteryEligible
} from "./material.js";
import { betaVariance } from "./statistics.js";
import { phi } from "./constants.js";
import {
  readMasteryStore,
  writeMasteryStore,
  readLegacyMasteryStore,
  hasLegacyMasteryMigrationRun,
  markLegacyMasteryMigrationRun,
  readMasteryWorkClock,
  writeMasteryWorkClock,
  serializeMasteryPayload,
  parseMasteryPayload,
  readMcqMasteryStore, writeMasteryReplicas,
  writeMasteryWorkVector, getMasteryDeviceId,
  readMcqMasteryReplicaSnapshot, writeMcqMasterySnapshot, getMcqMasteryReplicaStorageIssue,
  readMasteryReplicaSnapshot, getMasteryReplicaStorageIssue,
  readMasteryWorkVectorSnapshot, getMasteryWorkVectorStorageIssue,
  getUnitConversionReplicaStorageIssue,
  migrateFlatMcqStore, mergeReplicaSnapshots, mergeWorkVectors,
  readUnitConversionReplicas, writeUnitConversionReplicas,
  writeUnitConversionMasteryStore, flattenUnitConversionReplicas,
  mergeUnitConversionReplicas,
  readUnitConversionFlags, writeUnitConversionFlags, mergeUnitConversionFlags
} from "./storage.js";

let masteryState: MasteryState = {};
let masteryWork = 0;
let masteryReplicas: MasteryReplicaMap = {};
let masteryWorkVector: WorkVector = {};
let masteryDeviceId = "";
let mcqReplicas: McqReplicaMap = {};
let masteryStorageIssue: string | null = null;
let masteryWorkVectorStorageIssue: string | null = null;

function totalWork(vector: WorkVector = masteryWorkVector): number {
  return Object.values(vector).reduce((sum, value) => sum + (Number(value) || 0), 0);
}
function reconcileWorkVectorFromReplicas(): void {
  for (const shard of Object.values(masteryReplicas)) {
    for (const record of Object.values(shard.records || {})) {
      for (const [deviceId, coordinate] of Object.entries(record.lastWorkVector || {})) {
        if (!Number.isFinite(coordinate) || coordinate < 0) continue;
        masteryWorkVector[deviceId] = Math.max(masteryWorkVector[deviceId] || 0, coordinate);
      }
    }
  }
}
function localShard(): MasteryShard {
  if (!masteryDeviceId) masteryDeviceId = getMasteryDeviceId();
  let shard = masteryReplicas[masteryDeviceId];
  if (!shard) {
    shard = { revision: 0, records: {} };
    masteryReplicas[masteryDeviceId] = shard;
  }
  return shard;
}
function touchLocalShard(): void { localShard().revision++; }


export function configureMasteryModel(materialManifest: readonly MaterialTopic[] = []) {
  return configureMasteryMaterialModel(materialManifest);
}

export function configureMasteryPool(topics: readonly MaterialTopic[] = []) {
  return configureMasteryMaterialPool(topics);
}

/**
 * Returns the hierarchical ancestor path for a topic:
 * [topic.id, nearest category, ..., subject].
 */
export function getTopicAncestors(topic: MasteryTopic | string | null | undefined): string[] {
  if (!topic) return [];
  const value = typeof topic === "string" ? { id: topic } : topic;
  const categoryPath = Array.isArray(value.categoryPath) && value.categoryPath.length
    ? value.categoryPath
    : (value.category ? [value.category] : []);
  const list = [value.id, ...categoryPath.slice().reverse(), value.subject]
    .filter(item => typeof item === "string" && item.trim().length > 0);
  return [...new Set(list)];
}

function masteryKey(target: MasteryTarget | null | undefined): string | null {
  const raw = typeof target === "string"
    ? target
    : (target?.masteryId || target?.eqId || target?.id);
  return raw ? (resolveMasteryKey(raw) || raw) : null;
}
const MEASUREMENT_SOURCES = Object.freeze([
  "direct-numerical", "answer-reveal", "inferred-prerequisite", "equation-selection"
] as const satisfies readonly MeasurementSource[]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function emptyMeasurement(): MeasurementMetadata {
  return {
    sources: {
      "direct-numerical": { attempts: 0, correct: 0, incorrect: 0, partial: 0 },
      "answer-reveal": { attempts: 0, revealed: 0 },
      "inferred-prerequisite": { attempts: 0, correct: 0, incorrect: 0 },
      "equation-selection": { attempts: 0, correct: 0, incorrect: 0 }
    },
    diagnostics: {}
  };
}
function copyMeasurement(value: unknown): MeasurementMetadata {
  const result = emptyMeasurement();
  if (!isRecord(value) || !isRecord(value.sources)) return result;
  for (const source of MEASUREMENT_SOURCES) {
    const incoming = value.sources[source];
    if (!isRecord(incoming)) continue;
    for (const key of Object.keys(result.sources[source]) as Array<keyof MeasurementMetadata["sources"][typeof source]>) {
      const count = incoming[key];
      if (typeof count === "number" && Number.isSafeInteger(count) && count >= 0) {
        result.sources[source][key] = count;
      }
    }
  }
  if (isRecord(value.diagnostics)) {
    for (const [key, count] of Object.entries(value.diagnostics)) {
      if (typeof count === "number" && Number.isSafeInteger(count) && count >= 0) {
        result.diagnostics[key] = count;
      }
    }
  }
  return result;
}
function measurementDiagnosticKeys(diagnostic: unknown, source: MeasurementSource): string[] {
  const values: unknown[] = Array.isArray(diagnostic) ? diagnostic : diagnostic ? [diagnostic] : [];
  const keys: string[] = [];
  const equationReasons = new Set([
    "unknown_equation", "invalid_prefix", "equation_already_used",
    "ineligible_relation", "invalid_output_variable", "output_already_known",
    "prerequisites_not_known", "not_isolatable", "not_target_relevant",
    "invalid_path", "invalid_input", "target_is_given",
    "duplicate_or_missing_relation_id", "duplicate_equation",
    "redundant_equation", "not_yet_applicable", "target_unreachable",
    "irrelevant_equation"
  ]);
  for (const item of values) {
    if (!isRecord(item)) continue;
    const code = item.code;
    const role = item.role;
    if (code === "wrong-variable" && typeof role === "string" &&
        ["another-required", "given", "dag-connected"].includes(role)) {
      keys.push(`wrong-variable:${role}`);
    } else if (code === "equivalent-unit") {
      keys.push("equivalent-unit");
    } else if (code === "unknown") {
      keys.push("unknown");
    } else if (source === "equation-selection" && typeof code === "string" && equationReasons.has(code)) {
      keys.push(`equation-selection:${code}`);
    }
  }
  return keys;
}
function addMeasurementEvent(prior: unknown, options: EvidenceOptions["measurement"] = {}, success: boolean, partial: boolean, defaultSource: MeasurementSource): MeasurementMetadata {
  const measurement = copyMeasurement(prior);
  const requestedSource = options.source;
  const source: MeasurementSource = requestedSource && MEASUREMENT_SOURCES.includes(requestedSource)
    ? requestedSource
    : defaultSource;
  const counters = measurement.sources[source];
  const increment = (key: "attempts" | "correct" | "incorrect" | "partial" | "revealed"): void => {
    counters[key] = (counters[key] ?? 0) + 1;
  };
  increment("attempts");
  if (source === "answer-reveal") {
    increment("revealed");
  } else if (partial && source === "direct-numerical") {
    increment("partial");
  } else if (success) {
    increment("correct");
  } else {
    increment("incorrect");
  }
  for (const key of measurementDiagnosticKeys(options?.diagnostic, source)) {
    measurement.diagnostics[key] = (measurement.diagnostics[key] || 0) + 1;
  }
  return measurement;
}
function mergeMeasurementTotals(target: MeasurementMetadata, incoming: MeasurementMetadata): MeasurementMetadata {
  for (const source of MEASUREMENT_SOURCES) {
    for (const key of Object.keys(target.sources[source]) as Array<keyof MeasurementMetadata["sources"][typeof source]>) {
      target.sources[source][key] = (target.sources[source][key] ?? 0) + (incoming.sources[source][key] ?? 0);
    }
  }
  for (const [key, count] of Object.entries(incoming.diagnostics)) {
    target.diagnostics[key] = (target.diagnostics[key] || 0) + count;
  }
  return target;
}


function preservedEquationSelectionMetadata(record: Partial<MasteryEvidenceRecord> | null | undefined = {}) {
  const source = record ?? {};
  return {
    equationSelectionAttempts: Math.max(0, Math.trunc(Number(source.equationSelectionAttempts) || 0)),
    equationSelectionSuccesses: Math.max(0, Math.trunc(Number(source.equationSelectionSuccesses) || 0)),
    equationSelectionFailures: Math.max(0, Math.trunc(Number(source.equationSelectionFailures) || 0)),
    processedEventIds: Array.isArray(source.processedEventIds) ? [...source.processedEventIds] : [],
    measurement: copyMeasurement(source.measurement)
  };
}

function evidenceAt(record: MasteryEvidenceRecord | AggregateMasteryRecord | null | undefined, complexity: number, workNow: number, workVector: WorkVector | null = null): EvidenceSnapshot {
  if (!record) return { successes: 0, failures: 0, attempts: 0, partialAttempts: 0, equationSelectionAttempts: 0, equationSelectionSuccesses: 0, equationSelectionFailures: 0, retention: 1 };
  let elapsedExposure = 0;
  if ("lastWorkVector" in record && record.lastWorkVector && workVector) {
    for (const [id, current] of Object.entries(workVector)) {
      elapsedExposure += Math.max(0, current - (record.lastWorkVector[id] || 0));
    }
  } else {
    const lastWork = record.lastWork;
    elapsedExposure = Math.max(0, workNow - (typeof lastWork === "number" && Number.isFinite(lastWork) ? lastWork : workNow));
  }
  const retention = Math.exp(-complexity * elapsedExposure);
  return {
    successes: Math.max(0, Number(record.successes) || 0) * retention,
    failures: Math.max(0, Number(record.failures) || 0) * retention,
    attempts: Math.max(0, Math.trunc(Number(record.attempts) || 0)),
    partialAttempts: Math.max(0, Math.trunc(Number(record.partialAttempts) || 0)),
    equationSelectionAttempts: Math.max(0, Math.trunc(Number(record.equationSelectionAttempts) || 0)),
    equationSelectionSuccesses: Math.max(0, Math.trunc(Number(record.equationSelectionSuccesses) || 0)),
    equationSelectionFailures: Math.max(0, Math.trunc(Number(record.equationSelectionFailures) || 0)),
    retention
  };
}
function aggregateRecord(key: string, complexity: number): AggregateMasteryRecord | null {
  let successes = 0, failures = 0, attempts = 0, partialAttempts = 0;
  let equationSelectionAttempts = 0, equationSelectionSuccesses = 0, equationSelectionFailures = 0;
  let weightedRetention = 0, mass = 0;
  const measurement = emptyMeasurement();
  for (const shard of Object.values(masteryReplicas)) {
    const record = shard.records?.[key];
    if (!record) continue;
    const evidence = evidenceAt(record, complexity, masteryWork, masteryWorkVector);
    successes += evidence.successes; failures += evidence.failures;
    attempts += evidence.attempts; partialAttempts += evidence.partialAttempts;
    equationSelectionAttempts += evidence.equationSelectionAttempts;
    equationSelectionSuccesses += evidence.equationSelectionSuccesses;
    equationSelectionFailures += evidence.equationSelectionFailures;
    mergeMeasurementTotals(measurement, copyMeasurement(record.measurement));
    const evidenceMass = evidence.successes + evidence.failures;
    weightedRetention += evidence.retention * evidenceMass; mass += evidenceMass;
  }
  if (!attempts && !successes && !failures) return null;
  return { successes, failures, attempts, partialAttempts,
    equationSelectionAttempts, equationSelectionSuccesses, equationSelectionFailures,
    measurement, lastWork: masteryWork, retention: mass ? weightedRetention / mass : 1 };
}
function refreshAggregateState(): void {
  const keys = new Set<string>();
  for (const shard of Object.values(masteryReplicas)) {
    for (const key of Object.keys(shard.records || {})) keys.add(key);
  }
  masteryState = {};
  for (const key of keys) {
    const record = aggregateRecord(key, getFormulaComplexity({ id: key }, key));
    if (record) {
      // Keep the legacy flat store as a stable compatibility projection.
      // Source attribution and idempotency metadata live only in v5 replicas.
      masteryState[key] = {
        successes: record.successes,
        failures: record.failures,
        attempts: record.attempts,
        partialAttempts: record.partialAttempts,
        lastWork: record.lastWork
      };
    }
  }
}

/**
 * The v4 model stores discounted success/failure sufficient statistics, while
 * the previous browser store contains bounded boolean attempt histories and
 * topic ticks. Convert those histories once; old tick ages have no valid
 * mapping to the material-work clock, so legacy evidence starts at work=0 and
 * is discounted through any v4 work already recorded. The old store is kept.
 */
function migrateLegacyMasteryEvidence(): number {
  if (getMasteryReplicaStorageIssue() || hasLegacyMasteryMigrationRun()) return 0;
  const shard = localShard();
  let migratedRecords = 0;
  for (const [legacyKey, record] of Object.entries(readLegacyMasteryStore())) {
    if (!Array.isArray(record?.attempts)) continue;
    const history = record.attempts.filter((value: unknown): value is boolean => typeof value === "boolean");
    if (!history.length) continue;
    const key = masteryKey(legacyKey);
    if (!key) continue;
    const complexity = getFormulaComplexity({ id: legacyKey, masteryId: key }, key);
    const old = evidenceAt(shard.records[key], complexity, masteryWork, masteryWorkVector);
    const retention = Math.exp(-complexity * masteryWork);
    const successes = history.filter(Boolean).length * retention;
    shard.records[key] = {
      ...preservedEquationSelectionMetadata(shard.records[key]),
      successes: old.successes + successes,
      failures: old.failures + history.length * retention - successes,
      attempts: old.attempts + history.length,
      partialAttempts: old.partialAttempts,
      lastWorkVector: { ...masteryWorkVector }
    };
    migratedRecords++;
  }
  if (migratedRecords) {
    touchLocalShard(); refreshAggregateState(); saveMastery();
  }
  markLegacyMasteryMigrationRun();
  return migratedRecords;
}

/**
 * The owning topic no longer defines a private decay clock. Shared mastery
 * identities resolve to one global evidence record and one intrinsic difficulty.
 */
export function getMasteryDetails(equation: MasteryTarget, _topic: MasteryTopic | null = null): MasteryDetails {
  const key = masteryKey(equation);
  const complexity = getFormulaComplexity(equation, key);
  const priorStrength = complexity;
  const record = key ? aggregateRecord(key, complexity) : null;
  const evidence = evidenceAt(record, complexity, masteryWork);
  if (record && Number.isFinite(record.retention)) evidence.retention = record.retention;

  const alpha = priorStrength / 2 + evidence.successes;
  const beta = priorStrength / 2 + evidence.failures;
  const evidenceMass = evidence.successes + evidence.failures;
  const total = alpha + beta;
  const score = total > 0 ? alpha / total : 0.5;
  const hasEvidence = evidenceMass > Number.EPSILON * priorStrength;
  const hasAttempts = evidence.attempts > 0;
  // Selection mastery is separate from the Bayesian posterior mean. Historical
  // attempt coverage saturates at one complexity-scaled attempt per prior unit;
  // the observed evidence ratio is then discounted by the existing work-clock
  // retention. This permits exact 100% after sufficient all-correct evidence,
  // while continued practice elsewhere decays selection mastery toward zero.
  const selectionEvidenceCoverage = Math.max(0, Math.min(1, evidence.attempts / priorStrength));
  const selectionMastery = hasEvidence && evidenceMass > 0
    ? Math.max(0, Math.min(1,
      (evidence.successes / evidenceMass) * selectionEvidenceCoverage * evidence.retention
    ))
    : 0;

  return {
    key,
    complexity,
    hasAttempts,
    hasEvidence,
    evidenceState: hasEvidence ? "retained" : hasAttempts ? "decayed" : "unassessed",
    selectionMastery,
    selectionWeakness: 1 - selectionMastery,
    selectionEvidenceCoverage,
    retainedEvidenceMass: evidenceMass,
    attempts: evidence.attempts,
    partialAttempts: evidence.partialAttempts,
    equationSelectionAttempts: evidence.equationSelectionAttempts,
    equationSelectionSuccesses: evidence.equationSelectionSuccesses,
    equationSelectionFailures: evidence.equationSelectionFailures,
    measurement: copyMeasurement(record?.measurement),
    successes: evidence.successes,
    failures: evidence.failures,
    observedMastery: evidenceMass > 0
      ? evidence.successes / evidenceMass
      : null,
    confidence: evidenceMass / (priorStrength + evidenceMass),
    decayMultiplier: evidence.retention,
    score,
    posteriorMean: score,
    posteriorAlpha: alpha,
    posteriorBeta: beta,
    posteriorVariance: betaVariance(alpha, beta)
  };
}

/** Numeric mastery contract used by graph planning and cognitive fading. */
export function getSelectionMastery(equation: MasteryTarget, topic: MasteryTopic | null = null): number {
  return getMasteryDetails(equation, topic).selectionMastery;
}

/** Numeric endpoint-normalized mastery contract used by selection and fading. */
export function getDecayedMastery(equation: MasteryTarget, topic: MasteryTopic | null = null, options: DecayedMasteryOptions = {}): number | MasteryDetails {
  const details = getMasteryDetails(equation, topic);
  return options?.details ? details : details.selectionMastery;
}

function decayAndRecord(key: string, target: MasteryTarget, success: boolean, onlyExisting = false, evidenceOptions: EvidenceOptions = {}, source: "problem" | "equation-selection" = "problem"): boolean {
  if (onlyExisting && !masteryState[key]) return false;
  const shard = localShard();
  const priorRecord = shard.records[key] || null;
  const eventId = typeof evidenceOptions.eventId === "string" ? evidenceOptions.eventId.trim() : "";
  const processedEventIds = Array.isArray(priorRecord?.processedEventIds)
    ? priorRecord.processedEventIds
    : [];
  if (eventId && processedEventIds.includes(eventId)) return false;

  const complexity = getFormulaComplexity(target, key);
  const scale = getMasteryMaterialScale(complexity);
  const isEquationSelection = source === "equation-selection";
  const evidenceWeight = isEquationSelection ? phi(-2) : 1;
  const workWeight = isEquationSelection ? phi(-2) : 1;
  const workDelta = complexity / (scale.materialMass * scale.meanComplexity) * workWeight;
  const old = evidenceAt(priorRecord, complexity, masteryWork, masteryWorkVector);
  masteryWorkVector[masteryDeviceId] = (masteryWorkVector[masteryDeviceId] || 0) + workDelta;
  masteryWork = totalWork();
  const partial = !success && evidenceOptions.partial === true;
  const evidenceMass = (partial ? 0.5 : 1) * evidenceWeight;
  shard.records[key] = {
    successes: old.successes + (success ? evidenceWeight : 0),
    failures: old.failures + (success ? 0 : evidenceMass),
    attempts: old.attempts + 1,
    partialAttempts: old.partialAttempts + (partial ? 1 : 0),
    equationSelectionAttempts: old.equationSelectionAttempts + (isEquationSelection ? 1 : 0),
    equationSelectionSuccesses: old.equationSelectionSuccesses + (isEquationSelection && success ? 1 : 0),
    equationSelectionFailures: old.equationSelectionFailures + (isEquationSelection && !success ? 1 : 0),
    processedEventIds: eventId ? [...processedEventIds, eventId] : processedEventIds,
    measurement: addMeasurementEvent(
      priorRecord?.measurement,
      evidenceOptions.measurement,
      Boolean(success),
      partial,
      isEquationSelection ? "equation-selection" : "direct-numerical"
    ),
    lastWorkVector: { ...masteryWorkVector }
  };
  touchLocalShard(); refreshAggregateState();
  return true;
}

/**
 * Add prerequisite-transfer evidence at the current exposure coordinate.
 * The direct answer already advanced the global work clock, so ancestor
 * evidence must not advance it again.
 */
function recordRelatedEvidence(key: string, target: MasteryTarget, success: boolean, weight = 1, onlyExisting = false): boolean {
  if (onlyExisting && !masteryState[key]) return false;
  const amount = Number.isFinite(weight) ? Math.max(0, weight) : 0;
  if (!(amount > 0)) return false;
  const complexity = getFormulaComplexity(target, key);
  const shard = localShard();
  const old = evidenceAt(shard.records[key], complexity, masteryWork, masteryWorkVector);
  shard.records[key] = {
    ...preservedEquationSelectionMetadata(shard.records[key]),
    successes: old.successes + (success ? amount : 0),
    failures: old.failures + (success ? 0 : amount),
    attempts: old.attempts + 1,
    partialAttempts: old.partialAttempts,
    lastWorkVector: { ...masteryWorkVector }
  };
  touchLocalShard(); refreshAggregateState();
  return true;
}

function applyAncestorEvidence(entries: readonly AncestorEvidenceInput[] = [], success: boolean, onlyExisting = false): boolean {
  if (getMasteryReplicaStorageIssue()) {
    masteryStorageIssue = getMasteryReplicaStorageIssue();
    return false;
  }
  const unique = new Map();
  for (const entry of Array.isArray(entries) ? entries : []) {
    const target = typeof entry === "string"
      ? entry
      : (entry?.id || entry?.masteryId || entry?.eqId);
    if (!target) continue;
    const key = masteryKey(target);
    const weight = typeof entry === "string"
      ? 1
      : (Number.isFinite(entry.weight) ? Math.max(0, entry.weight) : 1);
    if (!key || !isMasteryEligible(target) || !(weight > 0)) continue;
    const prior = unique.get(key);
    if (!prior || weight > prior.weight) {
      unique.set(key, { key, target, weight });
    }
  }

  let changed = false;
  for (const entry of unique.values()) {
    changed = recordRelatedEvidence(
      entry.key, entry.target, success, entry.weight, onlyExisting
    ) || changed;
  }
  if (changed) saveMastery();
  return changed;
}

/**
 * One submitted or revealed answer is one evidence event. Its work cost is the
 * active-pool-normalized material cost of the exercised formula.
 */
export function recordAttempt(target: MasteryTarget, success: boolean, _topic: MasteryTopic | null = null, evidenceOptions: EvidenceOptions = {}): boolean {
  const storageIssue = getMasteryReplicaStorageIssue();
  if (storageIssue) { masteryStorageIssue = storageIssue; return false; }
  const key = masteryKey(target);
  if (!key || !isMasteryEligible(target)) return false;
  const changed = decayAndRecord(key, target, Boolean(success), false, evidenceOptions);
  if (changed) saveMastery();
  return changed;
}

/** Confirm that a measurement event is present in the authoritative persisted replica ledger. */
export function hasPersistedMasteryEvent(target: MasteryTarget, eventId: string): boolean {
  const key = masteryKey(target);
  const id = typeof eventId === "string" ? eventId.trim() : "";
  if (!key || !id) return false;
  const snapshot = readMasteryReplicaSnapshot();
  if (snapshot.status !== "valid") return false;
  return Object.values(snapshot.replicas).some(shard =>
    shard.records[key]?.processedEventIds?.includes(id) === true
  );
}

/**
 * Equation recognition is a lighter evidence source than numerical solving.
 * Its policy is intentionally fixed here: phi(-2) evidence and phi(-2)
 * material-work exposure. A stable event ID is required for crash-safe replay.
 */
export function recordEquationSelectionAttempt(target: MasteryTarget, success: boolean, { eventId, diagnostic }: EquationSelectionOptions = {}): boolean {
  const storageIssue = getMasteryReplicaStorageIssue();
  if (storageIssue) { masteryStorageIssue = storageIssue; return false; }
  const key = masteryKey(target);
  if (!key || !isMasteryEligible(target) ||
      typeof eventId !== "string" || !eventId.trim()) return false;
  const changed = decayAndRecord(key, target, Boolean(success), false, {
    eventId,
    measurement: { source: "equation-selection", diagnostic }
  }, "equation-selection");
  if (changed) saveMastery();
  return changed;
}

export function penalizeAncestors(ancestorIds: readonly AncestorEvidenceInput[] = [], _topic: MasteryTopic | null = null): boolean {
  return applyAncestorEvidence(ancestorIds, false, false);
}

export function reinforceAncestors(ancestorIds: readonly AncestorEvidenceInput[] = [], _topic: MasteryTopic | null = null): boolean {
  return applyAncestorEvidence(ancestorIds, true, true);
}

export function getMasteryWorkClock(): number { return totalWork(); }

export function loadMastery(): MasteryState {
  const replicaSnapshot = readMasteryReplicaSnapshot();
  if (replicaSnapshot.status === "invalid") {
    masteryStorageIssue = replicaSnapshot.reason;
    masteryReplicas = {};
    masteryWorkVector = {};
    masteryWork = 0;
    masteryDeviceId = "";
    masteryState = {};
    const mcqReplicaSnapshot = readMcqMasteryReplicaSnapshot();
    mcqReplicas = mcqReplicaSnapshot.status === "invalid" ? {} : mcqReplicaSnapshot.replicas;
    refreshAggregateState();
    return masteryState;
  }
  masteryStorageIssue = null;
  masteryReplicas = replicaSnapshot.replicas;
  masteryDeviceId = getMasteryDeviceId();

  const workVectorSnapshot = readMasteryWorkVectorSnapshot();
  masteryWorkVectorStorageIssue =
    workVectorSnapshot.status === "invalid" ? workVectorSnapshot.reason : null;
  masteryWorkVector = workVectorSnapshot.status === "invalid" ? {} : workVectorSnapshot.vector;
  reconcileWorkVectorFromReplicas();
  masteryWork = totalWork();
  const mcqReplicaSnapshot = readMcqMasteryReplicaSnapshot();
  const mcqReplicaSnapshotValid = mcqReplicaSnapshot.status !== "invalid";
  mcqReplicas = mcqReplicaSnapshotValid ? mcqReplicaSnapshot.replicas : {};

  if (Object.keys(masteryReplicas).length === 0) {
    const legacy = readMasteryStore(), oldWork = readMasteryWorkClock();
    const records: MasteryShard["records"] = {};
    for (const [key, record] of Object.entries(legacy)) {
      if (!record || !Number.isFinite(record.successes) || !Number.isFinite(record.failures)) continue;
      records[key] = {
        successes: record.successes, failures: record.failures,
        attempts: Math.max(0, Math.trunc(Number(record.attempts) || 0)),
        partialAttempts: Math.max(0, Math.trunc(Number(record.partialAttempts) || 0)),
        lastWorkVector: { "legacy-v4-local": Math.max(0, Math.min(oldWork, Number(record.lastWork) || 0)) }
      };
    }
    if (Object.keys(records).length) {
      masteryReplicas["legacy-v4-local"] = { revision: 1, records };
      masteryWorkVector["legacy-v4-local"] = oldWork;
    }
  }
  if (mcqReplicaSnapshotValid && Object.keys(mcqReplicas).length === 0) {
    const legacyMcq = readMcqMasteryStore();
    if (Object.keys(legacyMcq).length) mcqReplicas = migrateFlatMcqStore(legacyMcq);
  }
  masteryWork = totalWork();
  refreshAggregateState();
  if (mcqReplicaSnapshotValid) writeMcqMasterySnapshot(mcqReplicas);
  saveMastery();
  migrateLegacyMasteryEvidence();
  return masteryState;
}

export function saveMastery(): void {
  const replicaIssue = getMasteryReplicaStorageIssue();
  if (replicaIssue) {
    masteryStorageIssue = replicaIssue;
    return;
  }
  masteryWorkVectorStorageIssue = getMasteryWorkVectorStorageIssue();
  masteryWork = totalWork();
  refreshAggregateState();
  writeMasteryStore(masteryState);
  writeMasteryWorkClock(masteryWork);
  writeMasteryReplicas(masteryReplicas);
  if (!masteryWorkVectorStorageIssue) writeMasteryWorkVector(masteryWorkVector);
}

export function getMasteryStorageIssue(): string | null {
  masteryStorageIssue = getMasteryReplicaStorageIssue();
  masteryWorkVectorStorageIssue = getMasteryWorkVectorStorageIssue();
  return masteryStorageIssue ?? masteryWorkVectorStorageIssue;
}

export function getLearnerEvidenceStorageIssues(): readonly string[] {
  return Object.freeze([
    getMasteryStorageIssue(),
    getUnitConversionReplicaStorageIssue(),
    getMcqMasteryReplicaStorageIssue()
  ].filter((issue): issue is string => Boolean(issue)));
}

export function exportMasteryJSON(): string {
  const storageIssue = getMasteryStorageIssue() ?? getUnitConversionReplicaStorageIssue();
  if (storageIssue) throw new Error(storageIssue);
  const snapshot = readMcqMasteryReplicaSnapshot();
  if (snapshot.status === "invalid") throw new Error(snapshot.reason);
  mcqReplicas = snapshot.replicas;
  return serializeMasteryPayload(masteryState, masteryWork, {
    deviceId: masteryDeviceId || getMasteryDeviceId(),
    masteryReplicas, masteryWorkVector, mcqReplicas
  });
}

function mergeLegacyV4Payload(result: LegacyV4Import): void {
  // v4 had no device identity. Merge it conservatively into one legacy source:
  // retain the strongest observed per-key snapshot rather than double-counting
  // overlapping exports that may be copies of the same device.
  const sourceId = "legacy-v4-import";
  const current = masteryReplicas[sourceId] || { revision: 0, records: {} };
  const records = { ...current.records };
  let changed = false;
  for (const [key, record] of Object.entries(result.newState)) {
    const prior = records[key];
    const next = prior ? {
      ...prior,
      successes: Math.max(prior.successes, record.successes),
      failures: Math.max(prior.failures, record.failures),
      attempts: Math.max(prior.attempts, record.attempts),
      partialAttempts: Math.max(prior.partialAttempts, record.partialAttempts),
      lastWorkVector: { [sourceId]: Math.max(prior.lastWorkVector?.[sourceId] || 0, record.lastWork) }
    } : {
      successes: record.successes, failures: record.failures,
      attempts: record.attempts, partialAttempts: record.partialAttempts,
      lastWorkVector: { [sourceId]: record.lastWork }
    };
    if (JSON.stringify(next) !== JSON.stringify(prior)) {
      records[key] = next;
      changed = true;
    }
  }
  if (changed) masteryReplicas[sourceId] = { revision: current.revision + 1, records };
  masteryWorkVector[sourceId] = Math.max(masteryWorkVector[sourceId] || 0, result.masteryWork);

  if (result.mcqMastery) {
    const mcqSourceId = "legacy-v4-mcq";
    const priorShard = mcqReplicas[mcqSourceId] || { revision: 0, questions: {} };
    const incomingShard = migrateFlatMcqStore(result.mcqMastery, mcqSourceId)[mcqSourceId];
    if (!incomingShard) return;
    const questions = { ...priorShard.questions };
    let mcqChanged = false;
    for (const [key, incoming] of Object.entries(incomingShard.questions)) {
      const prior = questions[key];
      const priorCount = prior ? (prior.seenBase || 0) + prior.events.length : -1;
      const incomingCount = (incoming.seenBase || 0) + incoming.events.length;
      if (!prior || incomingCount > priorCount) {
        questions[key] = incoming;
        mcqChanged = true;
      }
    }
    if (mcqChanged) {
      mcqReplicas[mcqSourceId] = { revision: priorShard.revision + 1, questions };
    }
  }
}

export function importMasteryJSON(jsonStr: string): { success: true } | { success: false; reason: string } {
  const storageIssue = getMasteryStorageIssue() ?? getUnitConversionReplicaStorageIssue();
  if (storageIssue) return { success: false, reason: storageIssue };
  const snapshot = readMcqMasteryReplicaSnapshot();
  if (snapshot.status === "invalid") return { success: false, reason: snapshot.reason };
  mcqReplicas = snapshot.replicas;
  const result = parseMasteryPayload(jsonStr);
  if (!result.success) return result;
  if (result.version === 4) {
    mergeLegacyV4Payload(result);
  } else {
    const masteryMerge = mergeReplicaSnapshots(masteryReplicas, result.masteryReplicas);
    if (!masteryMerge.success) return masteryMerge;
    const mcqMerge = mergeReplicaSnapshots(mcqReplicas, result.mcqReplicas);
    if (!mcqMerge.success) return mcqMerge;
    const vector = mergeWorkVectors(masteryWorkVector, result.masteryWorkVector);
    if (!vector) return { success: false, reason: "Invalid mastery work vector" };
    const unitMerge = mergeUnitConversionReplicas(
      readUnitConversionReplicas(),
      result.unitConversionReplicas || {}
    );
    if (!unitMerge.success) return unitMerge;
    const flagMerge = mergeUnitConversionFlags(
      readUnitConversionFlags(),
      result.unitConversionFlags || { version: 1, flags: {} }
    );
    if (!flagMerge.success) return flagMerge;
    masteryReplicas = masteryMerge.value;
    mcqReplicas = mcqMerge.value;
    masteryWorkVector = vector;
    writeUnitConversionReplicas(unitMerge.value);
    writeUnitConversionMasteryStore(flattenUnitConversionReplicas(unitMerge.value));
    writeUnitConversionFlags(flagMerge.value);
  }
  // MCQ evidence changes only through import/MCQ activity, not formula saves.
  // Persist merged MCQ replicas here so routine formula attempts never rewrite
  // the entire MCQ event history or invalidate its incremental projection.
  writeMcqMasterySnapshot(mcqReplicas);
  masteryWork = totalWork();
  refreshAggregateState();
  saveMastery();
  return { success: true };
}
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
  writeMcqMasteryStore
} from "./storage.js";

let masteryState = {};
let masteryWork = 0;

export function configureMasteryModel(materialManifest = []) {
  return configureMasteryMaterialModel(materialManifest);
}

export function configureMasteryPool(topics = []) {
  return configureMasteryMaterialPool(topics);
}

/**
 * Returns the hierarchical ancestor path for a topic:
 * [topic.id, nearest category, ..., subject].
 */
export function getTopicAncestors(topic) {
  if (!topic) return [];
  const value = typeof topic === "string" ? { id: topic } : topic;
  const categoryPath = Array.isArray(value.categoryPath) && value.categoryPath.length
    ? value.categoryPath
    : (value.category ? [value.category] : []);
  const list = [value.id, ...categoryPath.slice().reverse(), value.subject]
    .filter(item => typeof item === "string" && item.trim().length > 0);
  return [...new Set(list)];
}

function masteryKey(target) {
  const raw = typeof target === "string"
    ? target
    : (target?.masteryId || target?.eqId || target?.id);
  return raw ? (resolveMasteryKey(raw) || raw) : null;
}

function evidenceAt(record, complexity, workNow) {
  if (!record) {
    return { successes: 0, failures: 0, attempts: 0, partialAttempts: 0, retention: 1 };
  }

  const lastWork = Number.isFinite(record.lastWork) ? record.lastWork : workNow;
  const elapsedExposure = Math.max(0, workNow - lastWork);
  const retention = Math.exp(-complexity * elapsedExposure);

  return {
    successes: Math.max(0, Number(record.successes) || 0) * retention,
    failures: Math.max(0, Number(record.failures) || 0) * retention,
    attempts: Math.max(0, Math.trunc(Number(record.attempts) || 0)),
    partialAttempts: Math.max(0, Math.trunc(Number(record.partialAttempts) || 0)),
    retention
  };
}

/**
 * The v4 model stores discounted success/failure sufficient statistics, while
 * the previous browser store contains bounded boolean attempt histories and
 * topic ticks. Convert those histories once; old tick ages have no valid
 * mapping to the material-work clock, so legacy evidence starts at work=0 and
 * is discounted through any v4 work already recorded. The old store is kept.
 */
function migrateLegacyMasteryEvidence() {
  if (hasLegacyMasteryMigrationRun()) return 0;

  const legacyState = readLegacyMasteryStore();
  let migratedRecords = 0;

  for (const [legacyKey, record] of Object.entries(legacyState)) {
    if (!Array.isArray(record?.attempts)) continue;
    const history = record.attempts.filter(value => typeof value === "boolean");
    if (history.length === 0) continue;

    const key = masteryKey(legacyKey);
    if (!key) continue;

    const complexity = getFormulaComplexity(
      { id: legacyKey, masteryId: key },
      key
    );
    const current = evidenceAt(masteryState[key], complexity, masteryWork);
    const legacyRetention = Math.exp(-complexity * masteryWork);
    const legacySuccesses = history.filter(Boolean).length * legacyRetention;
    const legacyFailures = history.length * legacyRetention - legacySuccesses;

    masteryState[key] = {
      successes: current.successes + legacySuccesses,
      failures: current.failures + legacyFailures,
      attempts: current.attempts + history.length,
      partialAttempts: current.partialAttempts,
      lastWork: masteryWork
    };
    migratedRecords++;
  }

  if (migratedRecords > 0) {
    writeMasteryStore(masteryState);
    writeMasteryWorkClock(masteryWork);
  }
  markLegacyMasteryMigrationRun();
  return migratedRecords;
}

/**
 * The owning topic no longer defines a private decay clock. Shared mastery
 * identities resolve to one global evidence record and one intrinsic difficulty.
 */
export function getMasteryDetails(equation, _topic = null) {
  const key = masteryKey(equation);
  const complexity = getFormulaComplexity(equation, key);
  const priorStrength = complexity;
  const record = key ? masteryState[key] : null;
  const evidence = evidenceAt(record, complexity, masteryWork);

  const alpha = priorStrength / 2 + evidence.successes;
  const beta = priorStrength / 2 + evidence.failures;
  const evidenceMass = evidence.successes + evidence.failures;
  const total = alpha + beta;
  const score = total > 0 ? alpha / total : 0.5;
  const hasEvidence = evidenceMass > Number.EPSILON * priorStrength;

  return {
    key,
    complexity,
    hasAttempts: evidence.attempts > 0,
    hasEvidence,
    attempts: evidence.attempts,
    partialAttempts: evidence.partialAttempts,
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
export function getDecayedMastery(equation, topic = null, options = {}) {
  const details = getMasteryDetails(equation, topic);
  return options?.details ? details : details.score;
}

function decayAndRecord(key, target, success, onlyExisting = false, evidenceOptions = {}) {
  if (onlyExisting && !masteryState[key]) return false;

  const complexity = getFormulaComplexity(target, key);
  const workBefore = masteryWork;
  const scale = getMasteryMaterialScale(complexity);
  const workDelta = complexity / (scale.materialMass * scale.meanComplexity);
  const workAfter = workBefore + workDelta;
  // The event advances integrated exposure for the active review pool.
  // Its own observation is recorded at the end of that exposure, so it does
  // not age itself; the same work ages every other formula.
  const old = evidenceAt(masteryState[key], complexity, workBefore);

  const partial = !success && evidenceOptions.partial === true;
  masteryState[key] = {
    successes: old.successes + (success ? 1 : 0),
    failures: old.failures + (success ? 0 : (partial ? 0.5 : 1)),
    attempts: old.attempts + 1,
    partialAttempts: old.partialAttempts + (partial ? 1 : 0),
    lastWork: workAfter
  };
  masteryWork = workAfter;
  return true;
}

/**
 * Add prerequisite-transfer evidence at the current exposure coordinate.
 * The direct answer already advanced the global work clock, so ancestor
 * evidence must not advance it again.
 */
function recordRelatedEvidence(key, target, success, weight = 1, onlyExisting = false) {
  if (onlyExisting && !masteryState[key]) return false;
  const amount = Number.isFinite(weight) ? Math.max(0, weight) : 0;
  if (!(amount > 0)) return false;

  const complexity = getFormulaComplexity(target, key);
  const old = evidenceAt(masteryState[key], complexity, masteryWork);
  masteryState[key] = {
    successes: old.successes + (success ? amount : 0),
    failures: old.failures + (success ? 0 : amount),
    attempts: old.attempts + 1,
    partialAttempts: old.partialAttempts,
    lastWork: masteryWork
  };
  return true;
}

function applyAncestorEvidence(entries = [], success, onlyExisting = false) {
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
export function recordAttempt(target, success, _topic = null, evidenceOptions = {}) {
  const key = masteryKey(target);
  if (!key || !isMasteryEligible(target)) return false;
  decayAndRecord(key, target, Boolean(success), false, evidenceOptions);
  saveMastery();
  return true;
}

export function penalizeAncestors(ancestorIds = [], _topic = null) {
  return applyAncestorEvidence(ancestorIds, false, false);
}

export function reinforceAncestors(ancestorIds = [], _topic = null) {
  return applyAncestorEvidence(ancestorIds, true, true);
}

export function getMasteryWorkClock() {
  return masteryWork;
}

export function loadMastery() {
  masteryState = readMasteryStore();
  masteryWork = readMasteryWorkClock();
  migrateLegacyMasteryEvidence();
  return masteryState;
}

export function saveMastery() {
  writeMasteryStore(masteryState);
  writeMasteryWorkClock(masteryWork);
}

export function exportMasteryJSON() {
  return serializeMasteryPayload(masteryState, masteryWork);
}

export function importMasteryJSON(jsonStr) {
  const result = parseMasteryPayload(jsonStr);
  if (!result.success) return result;

  masteryState = result.newState;
  masteryWork = result.masteryWork;
  if (result.mcqMastery) writeMcqMasteryStore(result.mcqMastery);
  saveMastery();
  return { success: true };
}

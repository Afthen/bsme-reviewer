/**
 * src/mastery/aggregation.js
 * Canonical material-weighted aggregation for Topic/Category/Subject mastery.
 *
 * Scores are pooled from formula material, not averaged from child percentages.
 * Unassessed material contributes zero mastery while remaining in the denominator;
 * evidence coverage is tracked separately from the mastery score.
 */
import { phi } from "./constants.js";
import { isCommonEq } from "./engine.js";

/**
 * Relative contribution of a formula to its owning topic's material pool.
 * Shared base equations are discounted because the same principle can occur
 * in multiple topics; unique equations retain unit weight.
 */
export function relationMaterialWeight(relation) {
  return isCommonEq(relation) ? phi(-1) : 1;
}

function normalizeObservation(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return {
      score: Math.max(0, Math.min(1, value)),
      hasEvidence: true,
      attempts: null
    };
  }

  if (value && typeof value === "object") {
    const score = Number.isFinite(value.score)
      ? Math.max(0, Math.min(1, value.score))
      : 0;
    return {
      score,
      hasEvidence: value.hasAttempts === true || value.hasEvidence === true,
      attempts: Number.isFinite(value.attempts) ? value.attempts : null
    };
  }

  return { score: 0, hasEvidence: false, attempts: null };
}

function finalizeAggregate({
  scoreSum = 0,
  materialWeight = 0,
  observed = 0,
  total = 0,
  observedMaterialWeight = 0,
  attempts = null
} = {}) {
  return {
    score: materialWeight > 0 ? scoreSum / materialWeight : 0,
    scoreSum,
    materialWeight,
    observedMaterialWeight,
    observed,
    total,
    hasEvidence: observed > 0,
    attempts: total === 1 ? attempts : null
  };
}

/**
 * Combine disjoint child summaries using their conserved material sums.
 *
 * This operation is associative: grouping formulas into Topics, Categories,
 * or Subjects cannot change the result. Callers must provide disjoint material
 * partitions; formula-key deduplication is performed when material is read.
 */
export function combineMasterySummaries(summaries = []) {
  let scoreSum = 0;
  let materialWeight = 0;
  let observed = 0;
  let total = 0;
  let observedMaterialWeight = 0;
  let attempts = null;

  for (const summary of summaries) {
    if (!summary || typeof summary !== "object") continue;
    scoreSum += Number.isFinite(summary.scoreSum) ? summary.scoreSum : 0;
    materialWeight += Number.isFinite(summary.materialWeight) ? summary.materialWeight : 0;
    observed += Number.isFinite(summary.observed) ? summary.observed : 0;
    total += Number.isFinite(summary.total) ? summary.total : 0;
    observedMaterialWeight += Number.isFinite(summary.observedMaterialWeight)
      ? summary.observedMaterialWeight
      : 0;
    attempts = summary.total === 1 ? summary.attempts : null;
  }

  return finalizeAggregate({
    scoreSum,
    materialWeight,
    observed,
    total,
    observedMaterialWeight,
    attempts
  });
}

/**
 * Compute one canonical pooled mastery summary from formula material entries.
 *
 * Each entry is either a relation, or { relation, topic }. The owning topic is
 * part of the deduplication identity because shared equations can have
 * topic-context-specific decay, even though their evidence key is shared.
 *
 * @param {Array} material formula relations or {relation, topic} entries
 * @param {Function} getMastery (relation, topic) -> score or mastery details
 */
export function summarizeMasteryMaterial(material = [], getMastery = () => 0) {
  let scoreSum = 0;
  let materialWeight = 0;
  let observed = 0;
  let total = 0;
  let observedMaterialWeight = 0;
  let attempts = null;
  const seen = new Set();

  for (const entry of Array.isArray(material) ? material : []) {
    const relation = entry?.relation || entry?.equation || entry;
    if (!relation || typeof relation !== "object" || relation.mastery === false) continue;

    const key = relation.masteryId || relation.id;
    if (typeof key !== "string" || !key) continue;

    const topic = entry?.relation ? (entry.topic ?? null) : null;
    const topicId = typeof topic === "string" ? topic : (topic?.id || "");
    const identity = `${topicId}\u0000${key}`;
    if (seen.has(identity)) continue;
    seen.add(identity);

    const weight = relationMaterialWeight(relation);
    const observation = normalizeObservation(getMastery(relation, topic));
    scoreSum += weight * observation.score;
    materialWeight += weight;
    total++;

    if (observation.hasEvidence) {
      observed++;
      observedMaterialWeight += weight;
    }
    attempts = total === 1 ? observation.attempts : null;
  }

  return finalizeAggregate({
    scoreSum,
    materialWeight,
    observed,
    total,
    observedMaterialWeight,
    attempts
  });
}

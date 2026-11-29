/**
 * src/mastery/aggregation.js
 * Associative, material-conserving aggregation over formula identities.
 *
 * Formula mass is derived from structural complexity. A shared mastery identity
 * divides its mass among owning topic contexts, so taxonomy regrouping conserves it.
 */
import { getMaterialWeight } from "./material.js";

export function relationMaterialWeight(relation, topic = null) {
  return getMaterialWeight(relation, topic);
}

function normalizeObservation(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return { score: Math.max(0, Math.min(1, value)), hasEvidence: true, attempts: null };
  }

  if (value && typeof value === "object") {
    const posteriorMean = Number.isFinite(value.posteriorAlpha) &&
      Number.isFinite(value.posteriorBeta)
      ? value.posteriorAlpha / (value.posteriorAlpha + value.posteriorBeta)
      : null;
    const rawScore = Number.isFinite(value.score) ? value.score : posteriorMean;
    return {
      score: Number.isFinite(rawScore) ? Math.max(0, Math.min(1, rawScore)) : 0.5,
      hasEvidence: typeof value.hasEvidence === "boolean"
        ? value.hasEvidence
        : value.hasAttempts === true,
      attempts: Number.isFinite(value.attempts) ? value.attempts : null
    };
  }

  return { score: 0.5, hasEvidence: false, attempts: null };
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
    score: materialWeight > 0 ? scoreSum / materialWeight : 0.5,
    scoreSum,
    materialWeight,
    observedMaterialWeight,
    observed,
    total,
    hasEvidence: observed > 0,
    attempts: total === 1 ? attempts : null
  };
}

/** Associative merge of disjoint descendant material partitions. */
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
    const childTotal = Number.isFinite(summary.total) ? summary.total : 0;
    if (childTotal > 0) {
      attempts = total === 0 && childTotal === 1 ? summary.attempts : null;
    }
    total += childTotal;
    observedMaterialWeight += Number.isFinite(summary.observedMaterialWeight)
      ? summary.observedMaterialWeight
      : 0;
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
 * Compute one pooled summary. Entries may be raw equations or
 * { equation, topic, materialWeight } projections. The topic is part of the
 * leaf identity for material allocation, not a separate evidence namespace.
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
    const relation = entry?.equation || entry;
    if (!relation || typeof relation !== "object" || relation.mastery === false) continue;

    const key = relation.masteryId || relation.id;
    if (typeof key !== "string" || !key) continue;

    const topic = entry?.equation ? (entry.topic ?? null) : null;
    const topicId = typeof topic === "string" ? topic : (topic?.id || "");
    const identity = `${topicId}\u0000${key}`;
    if (seen.has(identity)) continue;
    seen.add(identity);

    const declaredWeight = Number(entry?.materialWeight);
    const weight = Number.isFinite(declaredWeight) && declaredWeight >= 0
      ? declaredWeight
      : relationMaterialWeight(relation, topic);
    if (!(weight > 0)) continue;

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

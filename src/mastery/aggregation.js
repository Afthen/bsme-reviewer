/**
 * src/mastery/aggregation.js
 * Associative, identity-aware aggregation over recursive taxonomy partitions.
 *
 * Every subtree carries one contribution per canonical mastery identity.
 * Combining subtrees unions those identities and adds material shares. This
 * preserves both the pooled mean and posterior covariance for shared formulas.
 */
import { getMaterialWeight } from "./material.js";

export function relationMaterialWeight(relation, topic = null) {
  return getMaterialWeight(relation, topic);
}

function normalizeObservation(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return {
      score: Math.max(0, Math.min(1, value)),
      hasEvidence: true,
      attempts: null,
      variance: 0
    };
  }

  if (value && typeof value === "object") {
    const alpha = value.posteriorAlpha;
    const beta = value.posteriorBeta;
    const posteriorMean = Number.isFinite(alpha) &&
      Number.isFinite(beta) && alpha + beta > 0
      ? alpha / (alpha + beta)
      : null;
    const hasEvidence = typeof value.hasEvidence === "boolean"
      ? value.hasEvidence
      : value.hasAttempts === true;
    const rawScore = hasEvidence
      ? (Number.isFinite(value.score) ? value.score : posteriorMean)
      : 0.5;
    const variance = Number.isFinite(value.posteriorVariance)
      ? Math.max(0, value.posteriorVariance)
      : (Number.isFinite(alpha) && Number.isFinite(beta) && alpha > 0 && beta > 0
        ? (alpha * beta) / ((alpha + beta) ** 2 * (alpha + beta + 1))
        : 0);

    return {
      score: Number.isFinite(rawScore) ? Math.max(0, Math.min(1, rawScore)) : 0.5,
      hasEvidence,
      attempts: Number.isFinite(value.attempts) ? value.attempts : null,
      variance
    };
  }

  return { score: 0.5, hasEvidence: false, attempts: null, variance: 0 };
}

function assertSamePosterior(key, left, right) {
  const close = (a, b) =>
    Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(a), Math.abs(b));
  if (!close(left.score, right.score) || !close(left.variance, right.variance) ||
      left.hasEvidence !== right.hasEvidence) {
    throw new Error(
      `Mastery identity "${key}" resolved to different posterior states inside one recursive aggregate.`
    );
  }
}

function mergeContribution(target, incoming) {
  if (!target) return { ...incoming };
  assertSamePosterior(incoming.key, target, incoming);
  target.weight += incoming.weight;
  return target;
}

function finalizeContributions(contributions = new Map()) {
  let scoreSum = 0;
  let materialWeight = 0;
  let observed = 0;
  let observedMaterialWeight = 0;
  let observedScoreSum = 0;
  let varianceMass = 0;
  let weaknessMass = 0;

  for (const contribution of contributions.values()) {
    const weight = contribution.weight;
    scoreSum += weight * contribution.score;
    materialWeight += weight;
    weaknessMass += weight * (1 - contribution.score);
    varianceMass += weight * weight * contribution.variance;
    if (contribution.hasEvidence) {
      observed++;
      observedMaterialWeight += weight;
      observedScoreSum += weight * contribution.score;
    }
  }

  const total = contributions.size;
  const score = materialWeight > 0 ? scoreSum / materialWeight : 0.5;
  const variance = materialWeight > 0
    ? varianceMass / (materialWeight * materialWeight)
    : 0;

  return {
    score,
    scoreSum,
    observedScore: observedMaterialWeight > 0
      ? observedScoreSum / observedMaterialWeight
      : null,
    observedScoreSum,
    materialWeight,
    weaknessMass,
    observedMaterialWeight,
    observed,
    total,
    hasEvidence: observed > 0,
    attempts: total === 1
      ? contributions.values().next().value.attempts
      : null,
    varianceMass,
    variance,
    posteriorVariance: variance,
    posteriorSd: Math.sqrt(variance),
    // Kept as a value object so arbitrary subtree regrouping can merge
    // correlated/shared identities without losing their covariance.
    contributions
  };
}

/** Associative merge of disjoint or overlapping descendant partitions. */
export function combineMasterySummaries(summaries = []) {
  const contributions = new Map();
  for (const summary of summaries) {
    if (!(summary?.contributions instanceof Map)) continue;
    for (const [key, contribution] of summary.contributions) {
      contributions.set(
        key,
        mergeContribution(contributions.get(key), contribution)
      );
    }
  }
  return finalizeContributions(contributions);
}

/**
 * Compute a pooled summary. Input entries may be raw equations or
 * { equation, topic, materialWeight } projections. Topic-local leaves add
 * shares for the same identity; the identity is counted only once at ancestors.
 */
export function summarizeMasteryMaterial(material = [], getMastery = () => 0) {
  const contributions = new Map();
  const seenContexts = new Set();

  for (const entry of Array.isArray(material) ? material : []) {
    const relation = entry?.equation || entry;
    if (!relation || typeof relation !== "object" || relation.mastery === false) continue;

    const key = relation.masteryId || relation.id;
    if (typeof key !== "string" || !key) continue;

    const topic = entry?.equation ? (entry.topic ?? null) : null;
    const topicId = typeof topic === "string" ? topic : (topic?.id || "");
    const contextKey = `${topicId}\u0000${key}`;
    if (seenContexts.has(contextKey)) continue;
    seenContexts.add(contextKey);

    const declaredWeight = Number(entry?.materialWeight);
    const weight = Number.isFinite(declaredWeight) && declaredWeight >= 0
      ? declaredWeight
      : relationMaterialWeight(relation, topic);
    if (!(weight > 0)) continue;

    const observation = normalizeObservation(getMastery(relation, topic));
    const incoming = {
      key,
      weight,
      score: observation.score,
      hasEvidence: observation.hasEvidence,
      attempts: observation.attempts,
      variance: observation.variance
    };
    contributions.set(key, mergeContribution(contributions.get(key), incoming));
  }

  return finalizeContributions(contributions);
}

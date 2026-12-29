import type { MaterialEquation, MaterialTopic } from "@mastery/material.js";
import type { MasteryMaterialEntry, MasteryContribution, MasterySummary, NormalizedMasteryObservation, MasteryObservationInput } from "@mastery/types.js";
/**
 * src/mastery/aggregation.js
 * Associative, identity-aware aggregation over recursive taxonomy partitions.
 *
 * Every subtree carries one contribution per canonical mastery identity.
 * Combining subtrees unions those identities and adds material shares. This
 * preserves both the pooled mean and posterior covariance for shared formulas.
 */
import { getMaterialWeight } from "@mastery/material.js";

export function relationMaterialWeight(relation: MaterialEquation, topic: MaterialTopic | string | null = null): number {
  return getMaterialWeight(relation, topic);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function normalizeObservation(value: MasteryObservationInput): NormalizedMasteryObservation {
  if (isFiniteNumber(value)) {
    return {
      score: Math.max(0, Math.min(1, value)),
      hasEvidence: true,
      hasAttempts: true,
      selectionMastery: Math.max(0, Math.min(1, value)),
      attempts: null,
      variance: 0
    };
  }

  if (value && typeof value === "object") {
    const alpha = value.posteriorAlpha;
    const beta = value.posteriorBeta;
    const hasPosterior = isFiniteNumber(alpha) && isFiniteNumber(beta) && alpha + beta > 0;
    const posteriorMean = hasPosterior ? alpha / (alpha + beta) : null;
    const hasEvidence = typeof value.hasEvidence === "boolean"
      ? value.hasEvidence
      : value.hasAttempts === true;
    const attempts = isFiniteNumber(value.attempts) ? value.attempts : null;
    const hasAttempts = typeof value.hasAttempts === "boolean"
      ? value.hasAttempts
      : hasEvidence || (attempts !== null && attempts > 0);
    const rawScore = hasEvidence
      ? (isFiniteNumber(value.score) ? value.score : (posteriorMean ?? 0.5))
      : 0.5;
    const rawSelectionMastery = hasEvidence
      ? (isFiniteNumber(value.selectionMastery) ? value.selectionMastery : rawScore)
      : 0;
    const posteriorVariance = value.posteriorVariance;
    const variance = isFiniteNumber(posteriorVariance)
      ? Math.max(0, posteriorVariance)
      : (hasPosterior && alpha > 0 && beta > 0
        ? (alpha * beta) / ((alpha + beta) ** 2 * (alpha + beta + 1))
        : 0);

    return {
      score: Math.max(0, Math.min(1, rawScore)),
      hasEvidence,
      hasAttempts,
      selectionMastery: Math.max(0, Math.min(1, rawSelectionMastery)),
      attempts,
      variance
    };
  }

  return { score: 0.5, hasEvidence: false, hasAttempts: false, selectionMastery: 0, attempts: null, variance: 0 };
}

function assertSamePosterior(key: string, left: MasteryContribution, right: MasteryContribution): void {
  const close = (a: number, b: number): boolean =>
    Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(a), Math.abs(b));
  if (!close(left.score, right.score) || !close(left.selectionMastery, right.selectionMastery) ||
      !close(left.variance, right.variance) || left.hasEvidence !== right.hasEvidence ||
      left.hasAttempts !== right.hasAttempts) {
    throw new Error(
      `Mastery identity "${key}" resolved to different posterior states inside one recursive aggregate.`
    );
  }
}

function mergeContribution(target: MasteryContribution | undefined, incoming: MasteryContribution): MasteryContribution {
  if (!target) return { ...incoming };
  assertSamePosterior(incoming.key, target, incoming);
  target.weight += incoming.weight;
  return target;
}

function finalizeContributions(contributions: Map<string, MasteryContribution> = new Map()): MasterySummary {
  let scoreSum = 0;
  let materialWeight = 0;
  let observed = 0;
  let attempted = 0;
  let decayed = 0;
  let unassessed = 0;
  let observedMaterialWeight = 0;
  let observedScoreSum = 0;
  let selectionMasterySum = 0;
  let varianceMass = 0;
  let weaknessMass = 0;

  for (const contribution of contributions.values()) {
    const weight = contribution.weight;
    scoreSum += weight * contribution.score;
    materialWeight += weight;
    selectionMasterySum += weight * contribution.selectionMastery;
    weaknessMass += weight * (1 - contribution.selectionMastery);
    varianceMass += weight * weight * contribution.variance;
    if (contribution.hasAttempts) attempted++;
    else unassessed++;
    if (contribution.hasAttempts && !contribution.hasEvidence) decayed++;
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
    selectionMastery: materialWeight > 0 ? selectionMasterySum / materialWeight : 0,
    selectionWeakness: materialWeight > 0 ? weaknessMass / materialWeight : 1,
    observedScore: observedMaterialWeight > 0
      ? observedScoreSum / observedMaterialWeight
      : null,
    observedScoreSum,
    materialWeight,
    weaknessMass,
    observedMaterialWeight,
    observed,
    attempted,
    decayed,
    unassessed,
    total,
    hasEvidence: observed > 0,
    hasAttempts: attempted > 0,
    attempts: total === 1
      ? (contributions.values().next().value?.attempts ?? null)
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
export function combineMasterySummaries(summaries: readonly MasterySummary[] = []): MasterySummary {
  const contributions = new Map<string, MasteryContribution>();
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
export function summarizeMasteryMaterial(
  material: readonly MasteryMaterialEntry[] = [],
  getMastery: (relation: MaterialEquation, topic: MaterialTopic | string | null) => MasteryObservationInput = () => 0
): MasterySummary {
  const contributions = new Map<string, MasteryContribution>();
  const seenContexts = new Set();

  for (const entry of material) {
    const isProjection = "equation" in entry;
    const relation = isProjection ? entry.equation : entry;
    if (!relation || relation.mastery === false) continue;

    const key = relation.masteryId || relation.id;
    if (typeof key !== "string" || !key) continue;

    const topic = isProjection ? (entry.topic ?? null) : null;
    const topicId = typeof topic === "string" ? topic : (topic?.id || "");
    const contextKey = `${topicId}\u0000${key}`;
    if (seenContexts.has(contextKey)) continue;
    seenContexts.add(contextKey);

    const declaredWeight = isProjection ? Number(entry.materialWeight) : Number.NaN;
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
      hasAttempts: observation.hasAttempts,
      selectionMastery: observation.selectionMastery,
      attempts: observation.attempts,
      variance: observation.variance
    };
    contributions.set(key, mergeContribution(contributions.get(key), incoming));
  }

  return finalizeContributions(contributions);
}

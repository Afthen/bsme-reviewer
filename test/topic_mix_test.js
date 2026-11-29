/**
 * test/topic_mix_test.js
 * Regression cases for inverse-mastery hierarchical topic selection.
 */
import { phi, summarizeMasteryMaterial, combineMasterySummaries } from "../src/mastery/index.js";
import { relationWeaknessWeight } from "../src/core/problem_gen.js";
import {
  topicScore,
  pickWeakestTopic,
  inverseMasteryProbabilities
} from "../src/core/topic_mix.js";

function rel(id, mastery) {
  return { id, baseFormula: "a = b", mastery };
}

function getterFor(map) {
  return eq => (eq.id in map ? map[eq.id] : 0);
}

function assert(cond, msg) {
  if (!cond) throw new Error(`topic_mix test failed: ${msg}`);
}

function approx(a, b, eps = 1e-9) {
  return Math.abs(a - b) <= eps;
}

export function runTopicMixTests() {
  // 1. Existing relation-level weighting remains monotone and floored.
  const w0 = relationWeaknessWeight(0);
  const w5 = relationWeaknessWeight(0.5);
  const w9 = relationWeaknessWeight(0.9);
  assert(w0 > w5 && w5 > w9, "relation weakness weight monotone decreasing in mastery");
  assert(approx(relationWeaknessWeight(1), phi(-7)), "relation weakness weight floors at phi(-7)");

  // 2. Size-neutrality: topicScore uses a mean, not a sum.
  const smallRels = [rel("s1", 0.4), rel("s2", 0.4)];
  const bigRels = Array.from({ length: 40 }, (_, i) => rel(`b${i}`, 0.4));
  const uniform = getterFor(
    Object.fromEntries([...smallRels, ...bigRels].map(r => [r.id, 0.4])));
  assert(
    approx(topicScore(smallRels, uniform), topicScore(bigRels, uniform)),
    "topicScore independent of equation count"
  );

  // 3. Common material is discounted using the repository's invariant share.
  const mixedRels = [rel("u1", 0), rel("eq_base_c", 0.5)];
  const mixedGet = getterFor({ u1: 0, eq_base_c: 0.5 });
  const expectedMastery = (1 * 0 + phi(-1) * 0.5) / (1 + phi(-1));
  assert(
    approx(topicScore(mixedRels, mixedGet), 1 - expectedMastery),
    "topicScore is the canonical material-weighted inverse mastery"
  );

  // 4. Canonical aggregation is material-weighted and keeps evidence coverage separate.
  const aggregationTopic = { id: "aggregation-topic" };
  const aggregationMaterial = [
    { equation: rel("unique-mastered", 0), topic: aggregationTopic },
    { equation: rel("eq_base_shared", 0), topic: aggregationTopic },
    { equation: rel("unseen", 0), topic: aggregationTopic }
  ];
  const observations = new Map([
    ["unique-mastered", { score: 0.8, hasAttempts: true, attempts: 4 }],
    ["eq_base_shared", { score: 0.2, hasAttempts: true, attempts: 2 }],
    ["unseen", { score: 0, hasAttempts: false, attempts: 0 }]
  ]);
  const detailsFor = relation => observations.get(relation.id);
  const aggregate = summarizeMasteryMaterial(aggregationMaterial, detailsFor);
  const sharedWeight = phi(-1);
  const expectedScore = (0.8 + sharedWeight * 0.2) / (2 + sharedWeight);
  assert(approx(aggregate.score, expectedScore),
    "canonical aggregation weights shared formula material and includes unseen material as zero");
  assert(aggregate.observed === 2 && aggregate.total === 3,
    "evidence coverage is tracked separately from the material denominator");
  assert(approx(aggregate.materialWeight, 2 + sharedWeight),
    "material denominator conserves unique and shared relation weights");

  // Explicit mastery variants with one masteryId count once in one topic context.
  const duplicateVariantMaterial = [
    { equation: { id: "variant-a", masteryId: "family-key" }, topic: aggregationTopic },
    { equation: { id: "variant-b", masteryId: "family-key" }, topic: aggregationTopic },
    { equation: { id: "variant-b", masteryId: "family-key" }, topic: { id: "another-topic" } }
  ];
  const deduped = summarizeMasteryMaterial(duplicateVariantMaterial, () => ({
    score: 0.5, hasAttempts: true
  }));
  assert(deduped.total === 2,
    "explicit masteryId deduplicates only within the same topic context");

  // Pooled aggregation is associative across arbitrary taxonomy partitions.
  const left = summarizeMasteryMaterial(aggregationMaterial.slice(0, 1), detailsFor);
  const right = summarizeMasteryMaterial(aggregationMaterial.slice(1), detailsFor);
  const regrouped = combineMasterySummaries([left, right]);
  assert(approx(regrouped.score, aggregate.score)
    && approx(regrouped.materialWeight, aggregate.materialWeight)
    && regrouped.observed === aggregate.observed
    && regrouped.total === aggregate.total,
  "combining child summaries must equal aggregating all descendant material directly");

  // 5. Empty/single selection contracts and member validity.
  assert(pickWeakestTopic([], () => () => 0) === null, "empty pool -> null");
  const small = { id: "small", equations: smallRels };
  const big = { id: "big", equations: bigRels };
  const mixed = { id: "mixed", equations: mixedRels };
  assert(pickWeakestTopic([small], () => uniform) === small,
    "single-topic pool reduces to that topic");

  const pool = [small, big, mixed];
  for (let i = 0; i < 50; i++) {
    const pick = pickWeakestTopic(pool, t => (t === mixed ? mixedGet : uniform));
    assert(pool.includes(pick), "selection always returns a pool member");
  }

  // 6. Linear inverse-mastery probabilities are normalized among siblings.
  const binary = inverseMasteryProbabilities([0, 1]);
  assert(approx(binary[0], 1) && approx(binary[1], 0),
    "0% mastery receives all sibling probability against a 100% sibling");
  const proportional = inverseMasteryProbabilities([0.25, 0.75]);
  assert(approx(proportional[0], 0.75) && approx(proportional[1], 0.25),
    "selection shares are linearly proportional to 1 - mastery");
  const allMastered = inverseMasteryProbabilities([1, 1, 1]);
  assert(allMastered.every(p => approx(p, 1 / 3)),
    "all-zero weakness weights fall back to a live uniform distribution");

  // 7. Recursion matters: branch probability is decided before topic probability.
  const weak = { id: "weak", equations: [rel("weak-eq", 0)] };
  const strong = { id: "strong", equations: [rel("strong-eq", 1)] };
  const moderate = { id: "moderate", equations: [rel("moderate-eq", 0.75)] };
  const hierarchy = [
    { id: "weak", subject: "Machine Design", categoryPath: ["Couplings", "Flexible", "Deep Branch"] },
    { id: "strong", subject: "Machine Design", categoryPath: ["Couplings", "Rigid"] },
    { id: "moderate", subject: "Machine Design", categoryPath: ["Shafting", "Transmission"] }
  ];
  const hierarchicalPool = [weak, strong, moderate];
  const hierarchicalMastery = t => getterFor({
    "weak-eq": 0,
    "strong-eq": 1,
    "moderate-eq": 0.75
  });

  // Couplings mastery = (0 + 1) / 2 = 0.5; Shafting mastery = 0.75.
  // At the subject level, P(Couplings)=2/3 and P(Shafting)=1/3.
  // A 0.70 draw therefore enters Shafting, unlike a flat global draw, which
  // would still choose the 0%-mastered weak topic (flat share = 1 / 1.25).
  const branchFirst = pickWeakestTopic(
    hierarchicalPool, hierarchicalMastery, hierarchy, () => 0.70
  );
  assert(branchFirst === moderate,
    "selection must choose the category branch first, not flatten topics globally");

  // A separate draw reaches the deeper Flexible branch, then its topic leaf.
  const draws = [0.20, 0.95];
  const deepPick = pickWeakestTopic(
    hierarchicalPool, hierarchicalMastery, hierarchy, () => draws.shift() ?? 0
  );
  assert(deepPick === weak,
    "selection must continue through arbitrarily nested category levels");

  // 8. A fully mastered sibling set remains live and can still be sampled.
  const masteredA = { id: "mastered-a", equations: [rel("mastered-a-eq", 1)] };
  const masteredB = { id: "mastered-b", equations: [rel("mastered-b-eq", 1)] };
  const masteredManifest = [
    { id: "mastered-a", subject: "Stress", categoryPath: ["Strength", "Axial"] },
    { id: "mastered-b", subject: "Stress", categoryPath: ["Strength", "Bending"] }
  ];
  const masteredPick = pickWeakestTopic(
    [masteredA, masteredB],
    t => getterFor({ "mastered-a-eq": 1, "mastered-b-eq": 1 }),
    masteredManifest,
    () => 0.75
  );
  assert(masteredPick === masteredB,
    "uniform fallback lets 100%-mastered topics continue receiving review");

  // 9. Weakness preference within a shared taxonomy branch remains probabilistic.
  const picks = { small: 0, big: 0, mixed: 0 };
  const drawsCount = 2000;
  for (let i = 0; i < drawsCount; i++) {
    const pick = pickWeakestTopic(pool, t => (t === mixed ? mixedGet : uniform));
    picks[pick.id]++;
  }
  assert(picks.mixed > picks.small,
    "lower-mastery topics must receive more draws within the same branch");
  assert(picks.small > 0 && picks.big > 0,
    "nonzero weakness weights retain nonzero selection chances");

  return true;
}

/**
 * test/topic_mix_test.js
 * Posterior-sampled, recursive, material-conserving topic selection tests.
 */
import assert from "node:assert/strict";
import { summarizeMasteryMaterial, combineMasterySummaries } from "../src/mastery/index.js";
import { buildEquationMaterialProjection, formulaComplexity } from "../src/mastery/material.js";
import { sampleBetaPosterior } from "../src/mastery/statistics.js";
import { pickWeakestTopic, relationShare } from "../src/core/knowledge/topic_mix.js";
function mulberry32(seed) {
    return function rng() {
        let t = seed += 0x6D2B79F5;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function approx(a, b, eps = 1e-9) {
    return Math.abs(a - b) <= eps;
}
export function runTopicMixTests() {
    const shared = { id: "eq_base_shared", baseFormula: "x = A / B" };
    const unique = { id: "eq_unique", baseFormula: "y = F * d" };
    const projection = buildEquationMaterialProjection([
        { id: "topic_a", equations: [shared, unique] },
        { id: "topic_b", equations: [shared] }
    ]);
    // Intrinsic complexity, not an eq_base prefix or a golden-ratio discount,
    // determines material mass. Topic shares add back to the unique entity mass.
    const sharedA = projection.topics[0].equations.find(eq => eq.id === shared.id);
    const sharedB = projection.topics[1].equations.find(eq => eq.id === shared.id);
    assert.ok(approx(sharedA.materialWeight + sharedB.materialWeight, formulaComplexity(shared)));
    assert.ok(relationShare(sharedA, { id: "topic_a" }) > 0);
    // Aggregation is associative across any recursive category grouping.
    const material = [
        { equation: shared, topic: { id: "topic_a" }, materialWeight: sharedA.materialWeight },
        { equation: unique, topic: { id: "topic_a" }, materialWeight: projection.topics[0].equations[1].materialWeight },
        { equation: shared, topic: { id: "topic_b" }, materialWeight: sharedB.materialWeight }
    ];
    const scores = new Map([
        ["eq_base_shared", { score: 0.2, hasAttempts: true }],
        ["eq_unique", { score: 0.8, hasAttempts: true }]
    ]);
    const getDetails = equation => scores.get(equation.id);
    const whole = summarizeMasteryMaterial(material, getDetails);
    const left = summarizeMasteryMaterial(material.slice(0, 1), getDetails);
    const right = summarizeMasteryMaterial(material.slice(1), getDetails);
    const regrouped = combineMasterySummaries([left, right]);
    assert.ok(approx(whole.score, regrouped.score));
    assert.ok(approx(whole.materialWeight, regrouped.materialWeight));
    // Numeric lookup values are deterministic posterior point estimates.
    const weak = { id: "weak", equations: [{ id: "weak_eq" }] };
    const strong = { id: "strong", equations: [{ id: "strong_eq" }] };
    const sameBranch = [
        { id: "weak", subject: "Machine Design", categoryPath: ["Stress", "Axial"] },
        { id: "strong", subject: "Machine Design", categoryPath: ["Stress", "Bending"] }
    ];
    const picked = pickWeakestTopic([weak, strong], () => equation => equation.id === "weak_eq" ? 0.2 : 0.8, sameBranch, () => 0.5);
    assert.equal(picked, weak);
    assert.throws(() => pickWeakestTopic([weak, strong], () => equation => equation.id === "weak_eq" ? 0.2 : 0.8, sameBranch, () => Number.NaN), RangeError);
    // Taxonomy traversal remains valid at arbitrary folder depth.
    const deep = { id: "deep", equations: [{ id: "deep_eq" }] };
    const deepManifest = [{
            id: "deep", subject: "Engineering",
            categoryPath: ["A", "B", "C", "D", "E", "F", "G"]
        }];
    assert.equal(pickWeakestTopic([deep], () => () => 0.5, deepManifest, () => 0.5), deep);
    assert.equal(pickWeakestTopic([], () => () => 0.5), null);
    // Beta posterior summaries supply mastery means to the normalized weakness
    // distribution. Posterior sampling remains separately covered above.
    const rng = mulberry32(31);
    const weakPosterior = {
        posteriorAlpha: 2, posteriorBeta: 18, score: 0.1, hasEvidence: true
    };
    const strongPosterior = {
        posteriorAlpha: 18, posteriorBeta: 2, score: 0.9, hasEvidence: true
    };
    let weakWins = 0;
    const draws = 1000;
    for (let i = 0; i < draws; i++) {
        const weakDraw = sampleBetaPosterior(weakPosterior.posteriorAlpha, weakPosterior.posteriorBeta, rng);
        const strongDraw = sampleBetaPosterior(strongPosterior.posteriorAlpha, strongPosterior.posteriorBeta, rng);
        if (weakDraw < strongDraw)
            weakWins++;
    }
    assert.ok(weakWins > draws * 0.95, `weak posterior won only ${weakWins}/${draws} comparisons`);
    // The selector recursively pools expected weakness by conserved material,
    // rather than flattening all topics or choosing a single weakest branch.
    const nestedWeak = { id: "nested_weak", equations: [{
                id: "nested_weak_eq",
                masteryId: "nested_weak_eq"
            }] };
    const nestedStrong = { id: "nested_strong", equations: [{
                id: "nested_strong_eq",
                masteryId: "nested_strong_eq"
            }] };
    const nestedManifest = [
        { id: "nested_weak", subject: "Engineering", categoryPath: ["Deep", "Left"] },
        { id: "nested_strong", subject: "Engineering", categoryPath: ["Deep", "Right"] }
    ];
    const nestedPick = pickWeakestTopic([nestedWeak, nestedStrong], () => equation => equation.id === "nested_weak_eq"
        ? weakPosterior
        : strongPosterior, nestedManifest, mulberry32(77));
    assert.equal(nestedPick, nestedWeak);
    return true;
}

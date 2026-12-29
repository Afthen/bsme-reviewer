/**
 * test/mastery_selection_test.js
 * Conserved recursive weakness probabilities and graph-distance transfer.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSelectionMasses, sampleBetaPosterior, sampleCategoricalIndex, weightedSampleOrder } from "../src/mastery/statistics.js";
import { buildEquationMaterialProjection } from "../src/mastery/material.js";
import { getTopicSelectionDistribution } from "../src/core/knowledge/topic_mix.js";
import { FADING_THRESHOLD, phi } from "../src/mastery/constants.js";
import { pruneSolutionPath } from "../src/core/knowledge/graph_solver.js";
function close(left, right, epsilon = 1e-10) {
    return Math.abs(left - right) <= epsilon * Math.max(1, Math.abs(right));
}
test("normalized weakness probabilities preserve mastery dispersion and sum to one", () => {
    const mastery = [0.1, 0.35, 0.8];
    const weakness = mastery.map(value => 1 - value);
    const probabilities = normalizeSelectionMasses(weakness);
    const sum = probabilities.reduce((total, value) => total + value, 0);
    const meanMastery = mastery.reduce((total, value) => total + value, 0) / mastery.length;
    const totalWeakness = weakness.reduce((total, value) => total + value, 0);
    assert.ok(close(sum, 1));
    assert.ok(probabilities[0] > probabilities[1] && probabilities[1] > probabilities[2]);
    for (let index = 0; index < mastery.length; index++) {
        assert.ok(close((probabilities[index] - 1 / mastery.length) * totalWeakness, meanMastery - mastery[index]), "centered probability deviations must be a common scalar transform of centered mastery");
    }
    assert.deepEqual(normalizeSelectionMasses([0, 0, 0], [1, 2, 3]), [1 / 6, 2 / 6, 3 / 6]);
});
test("recursive topic probabilities are invariant under arbitrary category regrouping", () => {
    const shared = {
        id: "eq_shared",
        masteryId: "shared_identity",
        baseFormula: "p = F / A"
    };
    const topics = [
        { id: "topic_a", equations: [shared, { id: "eq_a", baseFormula: "x = a" }] },
        { id: "topic_b", equations: [shared, { id: "eq_b", baseFormula: "y = b + c" }] },
        { id: "topic_c", equations: [{ id: "eq_c", baseFormula: "z = (a + b) * (c + d)" }] }
    ];
    const projection = buildEquationMaterialProjection(topics);
    const mastery = new Map([
        ["shared_identity", 0.25],
        ["eq_a", 0.1],
        ["eq_b", 0.65],
        ["eq_c", 0.9]
    ]);
    const getMasteryFor = () => equation => mastery.get(equation.masteryId || equation.id);
    const flatManifest = topics.map(topic => ({
        id: topic.id,
        subject: "Engineering",
        categoryPath: []
    }));
    const deepManifest = [
        { id: "topic_a", subject: "Engineering", categoryPath: ["Root", "Left", "A"] },
        { id: "topic_b", subject: "Engineering", categoryPath: ["Root", "Right", "Nested", "B"] },
        { id: "topic_c", subject: "Engineering", categoryPath: ["Other", "C"] }
    ];
    const flat = getTopicSelectionDistribution(topics, getMasteryFor, flatManifest, projection.topics);
    const deep = getTopicSelectionDistribution(topics, getMasteryFor, deepManifest, projection.topics);
    const flatById = new Map(flat.map(entry => [entry.topicId, entry.probability]));
    const deepById = new Map(deep.map(entry => [entry.topicId, entry.probability]));
    const expectedWeakness = new Map();
    let totalWeakness = 0;
    for (const topic of projection.topics) {
        let mass = 0;
        for (const equation of topic.equations) {
            if (!equation.assessable || !(equation.materialWeight > 0))
                continue;
            const value = mastery.get(equation.masteryId || equation.id);
            mass += equation.materialWeight * (1 - value);
        }
        expectedWeakness.set(topic.id, mass);
        totalWeakness += mass;
    }
    assert.ok(close([...flatById.values()].reduce((sum, value) => sum + value, 0), 1));
    assert.ok(close([...deepById.values()].reduce((sum, value) => sum + value, 0), 1));
    for (const topic of topics) {
        const expected = expectedWeakness.get(topic.id) / totalWeakness;
        assert.ok(close(flatById.get(topic.id), expected), `flat probability for ${topic.id} must equal its conserved weakness share`);
        assert.ok(close(deepById.get(topic.id), expected), `nested probability for ${topic.id} must not change after regrouping`);
    }
});
test("an all-mastered branch falls back to conserved material proportions", () => {
    const topics = [
        { id: "maintenance_a", equations: [{ id: "eq_maintenance_a", baseFormula: "x = a" }] },
        { id: "maintenance_b", equations: [{ id: "eq_maintenance_b", baseFormula: "y = b + c" }] }
    ];
    const projection = buildEquationMaterialProjection(topics);
    const manifest = topics.map(topic => ({ id: topic.id, subject: "Engineering" }));
    const distribution = getTopicSelectionDistribution(topics, () => () => 1, manifest, projection.topics);
    for (const topic of topics) {
        const projected = projection.topics.find(entry => entry.id === topic.id);
        const expected = projected.equations[0].materialWeight / projection.materialMass;
        const actual = distribution.find(entry => entry.topicId === topic.id).probability;
        assert.ok(close(actual, expected));
    }
});
test("faded prerequisite transfer uses actual DAG ancestry and phi to the graph distance", () => {
    const steps = [
        { stepIdx: 0, targetVar: "a", id: "eq_a", masteryId: "eq_a", parentIndices: [], ancestorIndices: [] },
        { stepIdx: 1, targetVar: "b", id: "eq_b", masteryId: "eq_b", parentIndices: [0], ancestorIndices: [0] },
        { stepIdx: 2, targetVar: "c", id: "eq_c", masteryId: "eq_c", parentIndices: [0], ancestorIndices: [0] },
        { stepIdx: 3, targetVar: "d", id: "eq_d", masteryId: "eq_d", parentIndices: [1, 2], ancestorIndices: [0, 1, 2] }
    ];
    const mastery = new Map([
        ["eq_a", FADING_THRESHOLD + 0.1],
        ["eq_b", FADING_THRESHOLD + 0.1],
        ["eq_c", 0.2],
        ["eq_d", 0.2]
    ]);
    const solution = pruneSolutionPath(steps, "d", equation => mastery.get(equation.id) || 0, ["d"]);
    const finalStep = solution.find(step => step.targetVar === "d");
    assert.deepEqual(finalStep.fadedAncestorFeedback, [
        { id: "eq_b", depth: 1, weight: phi(-1) },
        { id: "eq_a", depth: 2, weight: phi(-2) }
    ]);
    const branchStep = solution.find(step => step.targetVar === "b");
    assert.deepEqual(branchStep.fadedAncestorFeedback, [
        { id: "eq_a", depth: 1, weight: phi(-1) }
    ]);
});
test("mastery random sources reject invalid injected draws without nondeterministic fallback", () => {
    const invalidValues = [
        Number.NaN,
        Number.POSITIVE_INFINITY,
        Number.NEGATIVE_INFINITY,
        -0.1,
        1,
        "0.5",
        undefined
    ];
    for (const invalid of invalidValues) {
        const invalidSource = () => invalid;
        assert.throws(() => sampleCategoricalIndex([0.25, 0.75], invalidSource), RangeError);
        assert.throws(() => sampleBetaPosterior(2, 3, invalidSource), RangeError);
        assert.throws(() => weightedSampleOrder(["a", "bb"], item => item.length, () => 1, invalidSource), RangeError);
    }
    assert.equal(sampleCategoricalIndex([1, 1], () => 0), 0);
    assert.equal(sampleCategoricalIndex([1, 1], () => 1 - Number.EPSILON), 1);
});

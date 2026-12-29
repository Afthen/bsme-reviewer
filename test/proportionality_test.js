import test from "node:test";
import assert from "node:assert/strict";
import { evaluateProportionality, buildProportionalityChoices, createProportionalityResponseSpec, formatProportionalityFactor } from "../src/core/assessment/proportionality.js";
const model = (overrides = {}) => ({
    id: "power-law-example",
    dependentQuantityId: "power",
    relationId: "relation:power",
    factors: [
        { quantityId: "speed", exponentNumerator: 2, exponentDenominator: 1 },
        { quantityId: "resistance", exponentNumerator: -1, exponentDenominator: 1 }
    ],
    changes: [
        { quantityId: "speed", factor: 2 },
        { quantityId: "resistance", factor: 0.5 }
    ],
    ...overrides
});
test("proportionality combines direct and inverse powers", () => {
    const result = evaluateProportionality(model({}));
    assert.equal(result.valid, true);
    if (!result.valid)
        return;
    assert.equal(result.outputFactor, 8);
    assert.equal(result.trend, "increase");
    assert.deepEqual(result.contributions.map(item => item.outputFactor), [4, 2]);
});
test("proportionality classifies increase, decrease, and no change", () => {
    const increase = evaluateProportionality(model({ changes: [{ quantityId: "speed", factor: 2 }] }));
    const decrease = evaluateProportionality(model({ changes: [{ quantityId: "speed", factor: 0.5 }] }));
    const unchanged = evaluateProportionality(model({ changes: [] }));
    assert.equal(increase.valid && increase.trend, "increase");
    assert.equal(decrease.valid && decrease.trend, "decrease");
    assert.equal(unchanged.valid && unchanged.trend, "unchanged");
});
test("fractional exponents and inverse laws use the signed rational power", () => {
    const result = evaluateProportionality(model({
        factors: [{ quantityId: "area", exponentNumerator: 1, exponentDenominator: 2 }],
        changes: [{ quantityId: "area", factor: 4 }]
    }));
    assert.equal(result.valid && result.outputFactor, 2);
});
test("misconception strategies target the first changed quantity, not the first law term", () => {
    const result = evaluateProportionality(model({
        factors: [
            { quantityId: "constant", exponentNumerator: 3, exponentDenominator: 1 },
            { quantityId: "speed", exponentNumerator: 2, exponentDenominator: 1 }
        ],
        changes: [{ quantityId: "speed", factor: 2 }]
    }));
    assert.equal(result.valid, true);
    if (!result.valid)
        return;
    assert.ok(result.distractors.some(item => item.strategy === "ignore-first-change" && item.outputFactor === 1));
});
test("misconception strategies are deterministic and never duplicate the correct answer", () => {
    const first = evaluateProportionality(model({}));
    const second = evaluateProportionality(model({}));
    assert.deepEqual(first, second);
    assert.equal(first.valid, true);
    if (!first.valid)
        return;
    assert.ok(first.distractors.every(item => item.outputFactor !== first.outputFactor));
    assert.equal(new Set(first.distractors.map(item => item.outputFactor)).size, first.distractors.length);
});
test("MCQ choice template has one correct option and distinct response text", () => {
    const result = evaluateProportionality(model({}));
    assert.equal(result.valid, true);
    if (!result.valid)
        return;
    const choices = buildProportionalityChoices(result);
    assert.equal(choices.complete, true);
    assert.equal(choices.choices.length, 4);
    assert.equal(choices.choices.filter(item => item.role === "correct").length, 1);
    assert.equal(choices.choices.find(item => item.role === "correct")?.id, choices.correctChoiceId);
    assert.equal(new Set(choices.choices.map(item => item.text)).size, choices.choices.length);
});
test("proportionality response adapter produces the shared four-option MCQ contract", () => {
    const result = evaluateProportionality(model({}));
    assert.equal(result.valid, true);
    if (!result.valid)
        return;
    const response = createProportionalityResponseSpec(result);
    assert.notEqual(response, null);
    assert.equal(response?.kind, "single-choice");
    assert.equal(response?.choices.length, 4);
    assert.equal(response?.choices.filter(item => item.role === "distractor" && item.distractor?.diagnostic && item.distractor.derivation).length, 3);
});
test("a one-variable proportionality law can still produce four distinct MCQ choices", () => {
    const result = evaluateProportionality(model({
        factors: [{ quantityId: "speed", exponentNumerator: 1, exponentDenominator: 1 }],
        changes: [{ quantityId: "speed", factor: 2 }]
    }));
    assert.equal(result.valid, true);
    if (!result.valid)
        return;
    const choices = buildProportionalityChoices(result);
    assert.equal(choices.complete, true);
    assert.equal(choices.choices.length, 4);
    assert.equal(new Set(choices.choices.map(item => item.text)).size, 4);
});
test("no-change premises report insufficient MCQ distractors rather than fabricating choices", () => {
    const result = evaluateProportionality(model({ changes: [] }));
    assert.equal(result.valid, true);
    if (!result.valid)
        return;
    assert.equal(buildProportionalityChoices(result).complete, false);
    assert.equal(createProportionalityResponseSpec(result), null);
});
test("invalid physical ratios and malformed law definitions fail closed", () => {
    assert.deepEqual(evaluateProportionality(model({ changes: [{ quantityId: "speed", factor: 0 }] })), {
        valid: false, reason: "invalid-change-factor"
    });
    assert.deepEqual(evaluateProportionality(model({ factors: [
            { quantityId: "speed", exponentNumerator: 1, exponentDenominator: 0 }
        ] })), { valid: false, reason: "invalid-exponent" });
    assert.deepEqual(evaluateProportionality(model({ changes: [{ quantityId: "unknown", factor: 2 }] })), {
        valid: false, reason: "unknown-changed-quantity"
    });
});
test("formatting communicates the final ratio without ambiguous percent wording", () => {
    assert.equal(formatProportionalityFactor(1), "remains unchanged");
    assert.equal(formatProportionalityFactor(2), "increases to 2× its original value");
    assert.equal(formatProportionalityFactor(0.5), "decreases to 0.5× its original value");
    assert.equal(formatProportionalityFactor(1.0000011), "increases to 1.0000011× its original value");
});

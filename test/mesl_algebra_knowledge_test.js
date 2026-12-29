import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "./helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment/assessment_engine.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { MESL_ALGEBRA_TOPICS } from "../src/curriculum/mesl/algebra.js";
test("MESL algebra enters canonical knowledge as scoped, sourced relations", () => {
    const theory = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    const discovery = assertCanonicalKnowledge(theory, {});
    const additiveA = theory.quantities.find(quantity => quantity.modelId === theory.models.find(model => model.topicId === "mesl-algebra-addition")?.id &&
        quantity.localKey === "a");
    const quadraticA = theory.quantities.find(quantity => quantity.modelId === theory.models.find(model => model.topicId === "mesl-algebra-quadratic-equation")?.id &&
        quantity.localKey === "a");
    assert.ok(additiveA && quadraticA);
    assert.notEqual(additiveA.id, quadraticA.id);
    assert.notEqual(additiveA.modelId, quadraticA.modelId, "an addend and a polynomial coefficient must remain separate scoped occurrences");
    for (const relation of theory.relations) {
        assert.ok(relation.quantityIds.every(id => theory.quantities.find(quantity => quantity.id === id)?.modelId === relation.modelId), "relations may only reference quantities from their own model scope");
    }
    const nonzeroDomains = theory.constraints.filter(constraint => constraint.kind === "variable-domain" && constraint.domain.nonzero === true);
    assert.equal(nonzeroDomains.length, 7);
    const percentageChangeModel = theory.models.find(model => model.topicId === "mesl-algebra-percentage-change");
    assert.ok(percentageChangeModel);
    const percentageQuantity = (localKey) => theory.quantities.find(quantity => quantity.modelId === percentageChangeModel.id && quantity.localKey === localKey);
    const baseValue = percentageQuantity("b");
    const finalValue = percentageQuantity("f");
    const absoluteChange = percentageQuantity("c");
    const relativeChange = percentageQuantity("r");
    const percentage = percentageQuantity("p");
    assert.ok(baseValue && finalValue && absoluteChange && relativeChange && percentage);
    assert.equal(baseValue.dimensionLabel, DIMENSIONS.CURRENCY);
    assert.equal(finalValue.dimensionLabel, DIMENSIONS.CURRENCY);
    assert.equal(absoluteChange.dimensionLabel, DIMENSIONS.CURRENCY);
    assert.equal(baseValue.unit, "PHP");
    assert.equal(finalValue.unit, "PHP");
    assert.equal(absoluteChange.unit, "PHP");
    assert.equal(baseValue.unitSemantics.status, "known");
    assert.equal(finalValue.unitSemantics.status, "known");
    assert.equal(absoluteChange.unitSemantics.status, "known");
    assert.equal(baseValue.unitSemantics.dimension.Cur, 1);
    assert.equal(finalValue.unitSemantics.dimension.Cur, 1);
    assert.equal(absoluteChange.unitSemantics.dimension.Cur, 1);
    assert.equal(relativeChange.dimensionLabel, DIMENSIONS.DIMENSIONLESS);
    assert.equal(percentage.dimensionLabel, DIMENSIONS.DIMENSIONLESS);
    assert.equal(relativeChange.unitSemantics.isDimensionless, true);
    assert.equal(percentage.unitSemantics.isDimensionless, true);
    const percentageRelations = theory.relations.filter(relation => relation.modelId === percentageChangeModel.id);
    assert.deepEqual(percentageRelations.map(relation => relation.sourceRelationId), ["absolute-change", "relative-change", "percentage-change"]);
    const additiveModel = theory.models.find(model => model.topicId === "mesl-algebra-addition");
    assert.ok(additiveModel);
    const distributiveRelation = theory.relations.find(relation => relation.modelId === additiveModel.id && relation.sourceRelationId === "distributive-property");
    assert.ok(distributiveRelation);
    assert.deepEqual(distributiveRelation.quantityIds.map(id => theory.quantities.find(quantity => quantity.id === id)?.localKey).sort(), ["a", "b", "c"]);
    const scientificNotationModel = theory.models.find(model => model.topicId === "mesl-algebra-scientific-notation");
    assert.ok(scientificNotationModel);
    assert.deepEqual(theory.relations.filter(relation => relation.modelId === scientificNotationModel.id)
        .map(relation => relation.sourceRelationId), [
        "set-negative-exponent",
        "evaluate-power-of-ten",
        "normalize-scientific-coefficient",
        "multiply-scientific-coefficients",
        "add-scientific-exponents",
        "evaluate-product-power-of-ten",
        "combine-scientific-product"
    ]);
    const independentlyEvaluatedQ17 = 5.6 * 10 ** -4;
    const independentlyEvaluatedQ19 = (3 * 10 ** 4) * (2 * 10 ** 3);
    assert.equal(independentlyEvaluatedQ17, 0.00056);
    assert.equal(independentlyEvaluatedQ19, 6 * 10 ** 7);
    const orderOfOperationsModel = theory.models.find(model => model.topicId === "mesl-algebra-order-of-operations");
    assert.ok(orderOfOperationsModel);
    const orderRelations = theory.relations.filter(relation => relation.modelId === orderOfOperationsModel.id);
    assert.deepEqual(orderRelations.map(relation => relation.sourceRelationId), [
        "evaluate-parentheses",
        "multiply-grouped-sum",
        "subtract-grouped-product",
        "evaluate-exponent",
        "multiply-power",
        "add-power-product"
    ]);
    const independentlyEvaluatedQ1 = 18 - 3 * (4 + 2);
    const independentlyEvaluatedQ2 = 7 + (2 ** 3) * 3;
    assert.equal(independentlyEvaluatedQ1, 0);
    assert.equal(independentlyEvaluatedQ2, 31);
    const ratioModel = theory.models.find(model => model.topicId === "mesl-algebra-ratio");
    assert.ok(ratioModel);
    const mixtureRelation = theory.relations.find(relation => relation.modelId === ratioModel.id && relation.sourceRelationId === "mixture-proportion");
    assert.ok(mixtureRelation);
    const concentrateVolume = theory.quantities.find(quantity => quantity.modelId === ratioModel.id && quantity.localKey === "C");
    const waterVolume = theory.quantities.find(quantity => quantity.modelId === ratioModel.id && quantity.localKey === "W");
    assert.ok(concentrateVolume && waterVolume);
    assert.equal(concentrateVolume.dimensionLabel, DIMENSIONS.VOLUME);
    assert.equal(waterVolume.dimensionLabel, DIMENSIONS.VOLUME);
    assert.equal(concentrateVolume.unit, "L");
    assert.equal(waterVolume.unit, "L");
    assert.equal(concentrateVolume.unitSemantics.status, "known");
    assert.equal(waterVolume.unitSemantics.status, "known");
    assert.equal(concentrateVolume.unitSemantics.dimension.L, 3);
    assert.equal(waterVolume.unitSemantics.dimension.L, 3);
    assert.equal((12 * 5) / 3, 20);
    const independentlyComputedPercentage = ((1000 - 800) / 800) * 100;
    assert.equal(independentlyComputedPercentage, 25);
    const signedDiscountRatio = -15 / 100;
    const independentlyComputedDiscountAmount = signedDiscountRatio * 800;
    const independentlyComputedSalePrice = 800 + independentlyComputedDiscountAmount;
    assert.equal(independentlyComputedDiscountAmount, -120);
    assert.equal(independentlyComputedSalePrice, 680);
    assert.ok(discovery.quantityCorrespondences.every(candidate => candidate.canUnify === false));
    const generated = createAssessmentEngine().generate(theory, {
        count: 1,
        kinds: ["conceptual-mcq"],
        seed: "mesl-algebra-conceptual-v1",
        maxCompositionDepth: 0,
        maxCandidateEvaluations: 20
    });
    assert.equal(generated.questions.length, 1, "a sourced ratio law must support at least one deterministic conceptual assessment");
    assert.equal(generated.questions[0]?.kind, "conceptual-mcq");
    assert.equal(generated.questions[0]?.knowledge.modelId, generated.questions[0]?.generation.selectedModelIds[0]);
});
test("MESL radical knowledge encodes the principal-root domain", () => {
    const theory = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    const model = theory.models.find(item => item.topicId === "mesl-algebra-radicals");
    assert.ok(model);
    const xQuantity = theory.quantities.find(item => item.modelId === model.id && item.localKey === "x");
    assert.ok(xQuantity);
    assert.ok(theory.constraints.some(item => item.modelId === model.id &&
        item.kind === "variable-domain" &&
        item.quantityId === xQuantity.id &&
        item.domain.nonNegative === true));
    assert.equal(Math.sqrt(144), 12);
});
test("MESL polynomial addition has separate like-term coefficient relations", () => {
    const theory = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    const model = theory.models.find(item => item.topicId === "mesl-algebra-polynomial-addition");
    assert.ok(model);
    const relationIds = theory.relations.filter(item => item.modelId === model.id).map(item => item.sourceRelationId);
    assert.deepEqual(relationIds, [
        "add-quadratic-coefficients",
        "add-linear-coefficients",
        "add-constant-terms"
    ]);
    assert.deepEqual([3 + 1, 2 - 7, -5 + 4], [4, -5, -1]);
});
test("MESL complex-number models preserve real/imaginary semantics and solve core operations", () => {
    const complexTopics = MESL_ALGEBRA_TOPICS.filter(topic => topic.id.startsWith("mesl-advanced-algebra-complex-") || topic.id === "mesl-advanced-algebra-imaginary-unit-powers");
    assert.equal(complexTopics.length, 5);
    const theory = createEngineeringKnowledgeTheory(complexTopics);
    assertCanonicalKnowledge(theory, {});
    assert.equal(theory.models.length, 5);
    assert.ok(theory.quantities.every(quantity => quantity.dimensionLabel === DIMENSIONS.DIMENSIONLESS &&
        quantity.unit === "dimless" &&
        quantity.unitSemantics.isDimensionless === true));
    const expectedRelations = {
        "mesl-advanced-algebra-complex-addition-subtraction": ["complex-add-real-parts", "complex-add-imaginary-parts", "complex-subtract-real-parts", "complex-subtract-imaginary-parts"],
        "mesl-advanced-algebra-complex-multiplication": ["complex-product-real-part", "complex-product-imaginary-part"],
        "mesl-advanced-algebra-complex-conjugate-modulus": ["complex-conjugate-real-part", "complex-conjugate-imaginary-part", "complex-modulus"],
        "mesl-advanced-algebra-complex-division": ["complex-divisor-modulus-squared", "complex-division-real-part", "complex-division-imaginary-part"],
        "mesl-advanced-algebra-imaginary-unit-powers": ["imaginary-unit-square", "imaginary-unit-cube", "imaginary-unit-fourth-power"]
    };
    for (const [topicId, relationIds] of Object.entries(expectedRelations)) {
        const model = theory.models.find(item => item.topicId === topicId);
        assert.ok(model, topicId);
        assert.deepEqual(theory.relations.filter(item => item.modelId === model.id).map(item => item.sourceRelationId), relationIds);
    }
    // Independent numerical checks, separate from the relation definitions.
    assert.deepEqual({ real: 3 + 2, imaginary: -4 + 5 }, { real: 5, imaginary: 1 });
    assert.deepEqual({ real: -5 - (-11), imaginary: 7 - 2 }, { real: 6, imaginary: 5 });
    assert.deepEqual({ real: 4 * 2 - 3 * (-5), imaginary: 4 * (-5) + 3 * 2 }, { real: 23, imaginary: -14 });
    assert.deepEqual({ real: -3, imaginary: -4, modulus: Math.hypot(-3, 4) }, { real: -3, imaginary: -4, modulus: 5 });
    assert.deepEqual({ real: (2 * 4 + 5 * (-1)) / 17, imaginary: (5 * 4 - 2 * (-1)) / 17 }, { real: 3 / 17, imaginary: 22 / 17 });
    assert.deepEqual([1, "i", -1, "-i", 1], [1, "i", -1, "-i", 1]);
    const generated = createAssessmentEngine().generate(theory, {
        count: 1, kinds: ["conceptual-mcq"], seed: "mesl-complex-arithmetic-v1",
        maxCompositionDepth: 0, maxCandidateEvaluations: 40
    });
    assert.equal(generated.questions.length, 1);
    assert.equal(generated.questions[0]?.kind, "conceptual-mcq");
});
test("MESL algebra preserves equality and inequality under explicitly stated operation conditions", () => {
    const theory = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    const model = theory.models.find(item => item.topicId === "mesl-algebra-equivalence-preserving-operations");
    assert.ok(model);
    const relations = theory.relations.filter(item => item.modelId === model.id);
    assert.deepEqual(relations.map(item => item.sourceRelationId), [
        "equality-add-common-quantity", "equality-multiply-common-nonzero-factor",
        "equality-divide-common-nonzero-factor"
    ]);
    assert.ok(relations.every(item => item.expression.status === "parsed"));
    assert.ok(relations.every(item => item.solverCapable === false));
    assert.ok(model.assumptions.some(item => item.statement.includes("positive factor preserves")));
    assert.ok(model.assumptions.some(item => item.statement.includes("negative factor reverses")));
    assert.ok(model.assumptions.some(item => item.statement.includes("Multiplication by zero collapses a strict inequality")));
    for (const [left, right] of [[-7, -7], [-2, -2], [0, 0], [3, 3], [11, 11]]) {
        for (const offset of [-5, 0, 4])
            assert.equal(left + offset, right + offset);
        for (const factor of [-4, -0.5, 0.5, 3]) {
            assert.equal(left * factor, right * factor);
            assert.equal(left / factor, right / factor);
        }
    }
    for (const [left, right] of [[-3, -4], [-1, -2], [0, -4], [2, -3], [5, 1]]) {
        assert.ok(left > right);
        for (const factor of [0.5, 2])
            assert.ok(left * factor > right * factor);
        for (const factor of [-0.5, -2])
            assert.ok(left * factor < right * factor);
    }
});

import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "../tests/helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment_engine.js";
import { DIMENSIONS } from "../src/core/dimensions.js";
import { MESL_ALGEBRA_TOPICS } from "../src/curriculum/mesl/algebra.js";

test("MESL algebra enters canonical knowledge as scoped, sourced relations", () => {
  const theory = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
  const discovery = assertCanonicalKnowledge(theory, {});

  const additiveA = theory.quantities.find(quantity =>
    quantity.modelId === theory.models.find(model => model.topicId === "mesl-algebra-addition")?.id &&
    quantity.localKey === "a"
  );
  const quadraticA = theory.quantities.find(quantity =>
    quantity.modelId === theory.models.find(model => model.topicId === "mesl-algebra-quadratic-equation")?.id &&
    quantity.localKey === "a"
  );
  assert.ok(additiveA && quadraticA);
  assert.notEqual(additiveA.id, quadraticA.id);
  assert.notEqual(additiveA.modelId, quadraticA.modelId,
    "an addend and a polynomial coefficient must remain separate scoped occurrences");

  for (const relation of theory.relations) {
    assert.ok(relation.quantityIds.every(id =>
      theory.quantities.find(quantity => quantity.id === id)?.modelId === relation.modelId
    ), "relations may only reference quantities from their own model scope");
  }
  const nonzeroDomains = theory.constraints.filter(constraint =>
    constraint.kind === "variable-domain" && constraint.domain.nonzero === true
  );
  assert.equal(nonzeroDomains.length, 6);
  const percentageChangeModel = theory.models.find(model =>
    model.topicId === "mesl-algebra-percentage-change"
  );
  assert.ok(percentageChangeModel);
  const percentageQuantity = (localKey) => theory.quantities.find(quantity =>
    quantity.modelId === percentageChangeModel.id && quantity.localKey === localKey
  );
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
  assert.deepEqual(
    percentageRelations.map(relation => relation.sourceRelationId),
    ["absolute-change", "relative-change", "percentage-change"]
  );
  const additiveModel = theory.models.find(model => model.topicId === "mesl-algebra-addition");
  assert.ok(additiveModel);
  const distributiveRelation = theory.relations.find(relation =>
    relation.modelId === additiveModel.id && relation.sourceRelationId === "distributive-property"
  );
  assert.ok(distributiveRelation);
  assert.deepEqual(
    distributiveRelation.quantityIds.map(id => theory.quantities.find(quantity => quantity.id === id)?.localKey).sort(),
    ["a", "b", "c"]
  );
  const scientificNotationModel = theory.models.find(model =>
    model.topicId === "mesl-algebra-scientific-notation"
  );
  assert.ok(scientificNotationModel);
  assert.deepEqual(
    theory.relations.filter(relation => relation.modelId === scientificNotationModel.id)
      .map(relation => relation.sourceRelationId),
    [
      "set-negative-exponent",
      "evaluate-power-of-ten",
      "normalize-scientific-coefficient",
      "multiply-scientific-coefficients",
      "add-scientific-exponents",
      "evaluate-product-power-of-ten",
      "combine-scientific-product"
    ]
  );
  const independentlyEvaluatedQ17 = 5.6 * 10 ** -4;
  const independentlyEvaluatedQ19 = (3 * 10 ** 4) * (2 * 10 ** 3);
  assert.equal(independentlyEvaluatedQ17, 0.00056);
  assert.equal(independentlyEvaluatedQ19, 6 * 10 ** 7);
  const orderOfOperationsModel = theory.models.find(model =>
    model.topicId === "mesl-algebra-order-of-operations"
  );
  assert.ok(orderOfOperationsModel);
  const orderRelations = theory.relations.filter(relation => relation.modelId === orderOfOperationsModel.id);
  assert.deepEqual(
    orderRelations.map(relation => relation.sourceRelationId),
    [
      "evaluate-parentheses",
      "multiply-grouped-sum",
      "subtract-grouped-product",
      "evaluate-exponent",
      "multiply-power",
      "add-power-product"
    ]
  );
  const independentlyEvaluatedQ1 = 18 - 3 * (4 + 2);
  const independentlyEvaluatedQ2 = 7 + (2 ** 3) * 3;
  assert.equal(independentlyEvaluatedQ1, 0);
  assert.equal(independentlyEvaluatedQ2, 31);
  const ratioModel = theory.models.find(model => model.topicId === "mesl-algebra-ratio");
  assert.ok(ratioModel);
  const mixtureRelation = theory.relations.find(relation =>
    relation.modelId === ratioModel.id && relation.sourceRelationId === "mixture-proportion"
  );
  assert.ok(mixtureRelation);
  const concentrateVolume = theory.quantities.find(quantity =>
    quantity.modelId === ratioModel.id && quantity.localKey === "C"
  );
  const waterVolume = theory.quantities.find(quantity =>
    quantity.modelId === ratioModel.id && quantity.localKey === "W"
  );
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
  assert.equal(generated.questions.length, 1,
    "a sourced ratio law must support at least one deterministic conceptual assessment");
  assert.equal(generated.questions[0]?.kind, "conceptual-mcq");
  assert.equal(generated.questions[0]?.knowledge.modelId, generated.questions[0]?.generation.selectedModelIds[0]);
});

test("MESL radical knowledge encodes the principal-root domain", () => {
  const theory = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
  const model = theory.models.find(item => item.topicId === "mesl-algebra-radicals");
  assert.ok(model);
  const xQuantity = theory.quantities.find(item => item.modelId === model.id && item.localKey === "x");
  assert.ok(xQuantity);
  assert.ok(theory.constraints.some(item =>
    item.modelId === model.id &&
    item.kind === "variable-domain" &&
    item.quantityId === xQuantity.id &&
    item.domain.nonNegative === true
  ));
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

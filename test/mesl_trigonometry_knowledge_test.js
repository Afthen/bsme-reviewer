import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "../tests/helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/engineering_theory.js";
import { MESL_TRIGONOMETRY_TOPICS } from "../src/curriculum/mesl/trigonometry.js";

test("MESL plane and spherical trigonometry enter the canonical knowledge model with dimensioned, sourced facts", () => {
  const theory = createEngineeringKnowledgeTheory(MESL_TRIGONOMETRY_TOPICS);
  const discovery = assertCanonicalKnowledge(theory, {});

  const planeSine = theory.models.find(model => model.topicId === "mesl-plane-trig-sine-ratio");
  const sphericalCosine = theory.models.find(model => model.topicId === "mesl-spherical-trig-law-of-cosines");
  assert.ok(planeSine && sphericalCosine);
  const planeSide = theory.quantities.find(quantity => quantity.modelId === planeSine.id && quantity.localKey === "o");
  const planeRatio = theory.quantities.find(quantity => quantity.modelId === planeSine.id && quantity.localKey === "s");
  const sphericalSide = theory.quantities.find(quantity => quantity.modelId === sphericalCosine.id && quantity.localKey === "a");
  assert.equal(planeSide?.dimensionLabel, "Length");
  assert.equal(planeSide?.unit, "m");
  assert.equal(planeRatio?.dimensionLabel, "Dimensionless");
  assert.equal(sphericalSide?.dimensionLabel, "Angle");
  assert.equal(sphericalSide?.unit, "rad");

  const vertical = theory.models.find(model => model.topicId === "mesl-trig-inclined-member-vertical-projection");
  const horizontal = theory.models.find(model => model.topicId === "mesl-trig-inclined-member-horizontal-projection");
  assert.ok(vertical && horizontal);
  const quantity = (model, key) => theory.quantities.find(item => item.modelId === model.id && item.localKey === key);
  for (const model of [vertical, horizontal]) {
    assert.equal(quantity(model, "memberLength")?.dimensionLabel, "Length");
    assert.equal(quantity(model, "memberLength")?.unit, "m");
    assert.equal(quantity(model, "inclination")?.dimensionLabel, "Angle");
    assert.equal(quantity(model, "inclination")?.unit, "rad");
  }
  assert.equal(quantity(vertical, "verticalProjection")?.dimensionLabel, "Length");
  assert.equal(quantity(vertical, "verticalProjection")?.unit, "m");
  assert.equal(quantity(horizontal, "horizontalProjection")?.dimensionLabel, "Length");
  assert.equal(quantity(horizontal, "horizontalProjection")?.unit, "m");
  const projectionRelations = theory.relations.filter(relation => relation.modelId === vertical.id || relation.modelId === horizontal.id);
  assert.equal(projectionRelations.length, 2);
  assert.ok(projectionRelations.every(relation => relation.expression.status === "parsed" && relation.solverCapable));
  const memberLength = 10;
  const inclination = Math.PI / 6;
  assert.ok(Math.abs(memberLength * Math.sin(inclination) - 5) < 1e-12);
  assert.ok(Math.abs(memberLength * Math.cos(inclination) - 5 * Math.sqrt(3)) < 1e-12);
});

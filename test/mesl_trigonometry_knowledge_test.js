import test from "node:test";
import assert from "node:assert/strict";
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "../src/core/engineering_theory.js";
import { MESL_TRIGONOMETRY_TOPICS } from "../src/curriculum/mesl/trigonometry.js";

test("MESL plane and spherical trigonometry enter the canonical knowledge model with dimensioned, sourced facts", () => {
  const theory = createEngineeringKnowledgeTheory(MESL_TRIGONOMETRY_TOPICS);
  assert.equal(theory.models.length, 9);
  assert.equal(theory.quantities.length, 31);
  assert.equal(theory.relations.length, 9);
  assert.equal(theory.constraints.length, 23);
  assert.ok(theory.relations.every(relation => relation.expression.status === "parsed"));
  assert.ok(theory.relations.every(relation => relation.unresolvedLocalKeys.length === 0));
  assert.ok(theory.relations.every(relation => relation.provenance.evidenceKind === "authored"));
  assert.ok(theory.quantities.every(quantity => quantity.unitSemantics.status === "known"));
  assert.ok(theory.constraints.every(constraint => constraint.kind !== "opaque"));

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

  const discovery = discoverEngineeringKnowledgeStructures(theory);
  assert.equal(discovery.version, 1);
  assert.equal(discovery.diagnostics.unsupportedRelationCount, 0);
  assert.equal(discovery.diagnostics.opaqueConstraintCount, 0);
  assert.equal(discovery.diagnostics.unknownUnitQuantityCount, 0);
});

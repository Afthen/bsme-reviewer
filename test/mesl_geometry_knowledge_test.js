import test from "node:test";
import assert from "node:assert/strict";
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "../src/core/engineering_theory.js";
import { MESL_GEOMETRY_TOPICS } from "../src/curriculum/mesl/geometry.js";

test("MESL plane, solid, and analytic geometry enter canonical knowledge with physical dimensions", () => {
  const theory = createEngineeringKnowledgeTheory(MESL_GEOMETRY_TOPICS);
  assert.equal(theory.models.length, 13);
  assert.equal(theory.quantities.length, 51);
  assert.equal(theory.relations.length, 13);
  assert.equal(theory.constraints.length, 18);
  assert.ok(theory.relations.every(relation => relation.expression.status === "parsed"));
  assert.ok(theory.relations.every(relation => relation.unresolvedLocalKeys.length === 0));
  assert.ok(theory.relations.every(relation => relation.provenance.evidenceKind === "authored"));
  assert.ok(theory.quantities.every(quantity => quantity.unitSemantics.status === "known"));
  assert.ok(theory.constraints.every(constraint => constraint.kind !== "opaque"));

  const modelFor = (topicId) => theory.models.find(model => model.topicId === topicId);
  const occurrence = (topicId, localKey) => {
    const model = modelFor(topicId);
    return model ? theory.quantities.find(quantity => quantity.modelId === model.id && quantity.localKey === localKey) : undefined;
  };
  assert.equal(occurrence("mesl-plane-geometry-circle-area", "A")?.dimensionLabel, "Area");
  assert.equal(occurrence("mesl-plane-geometry-circle-area", "A")?.unit, "m^2");
  assert.equal(occurrence("mesl-solid-geometry-cylinder", "V")?.dimensionLabel, "Volume");
  assert.equal(occurrence("mesl-solid-geometry-cylinder", "V")?.unit, "m^3");
  assert.equal(occurrence("mesl-analytic-geometry-slope", "m")?.dimensionLabel, "Dimensionless");
  assert.equal(occurrence("mesl-analytic-geometry-slope", "x")?.dimensionLabel, "Length");

  const discovery = discoverEngineeringKnowledgeStructures(theory);
  assert.equal(discovery.version, 1);
  assert.equal(discovery.diagnostics.unsupportedRelationCount, 0);
  assert.equal(discovery.diagnostics.opaqueConstraintCount, 0);
  assert.equal(discovery.diagnostics.unknownUnitQuantityCount, 0);
});

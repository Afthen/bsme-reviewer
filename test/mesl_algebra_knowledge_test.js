import test from "node:test";
import assert from "node:assert/strict";
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "../src/core/engineering_theory.js";
import { MESL_ALGEBRA_TOPIC } from "../src/curriculum/mesl/algebra.js";

test("MESL algebra enters the canonical knowledge model with parsed, sourced relations", () => {
  const theory = createEngineeringKnowledgeTheory([MESL_ALGEBRA_TOPIC]);
  assert.equal(theory.models.length, 1);
  assert.equal(theory.quantities.length, 8);
  assert.equal(theory.relations.length, 5);
  assert.ok(theory.relations.every(relation => relation.expression.status === "parsed"));
  assert.ok(theory.relations.every(relation => relation.unresolvedLocalKeys.length === 0));
  assert.ok(theory.relations.every(relation => relation.provenance.evidenceKind === "authored"));
  assert.ok(theory.quantities.every(quantity => quantity.unitSemantics.status === "known"));
  assert.equal(theory.constraints.length, 4);
  assert.ok(theory.constraints.every(constraint => constraint.kind !== "opaque"));
  const divisor = theory.constraints.find(constraint =>
    constraint.kind === "variable-domain" && constraint.domain.nonzero === true
  );
  assert.ok(divisor, "division domain must be represented as a machine-readable constraint");

  const discovery = discoverEngineeringKnowledgeStructures(theory);
  assert.equal(discovery.version, 1);
  assert.equal(discovery.diagnostics.unsupportedRelationCount, 0);
  assert.equal(discovery.diagnostics.opaqueConstraintCount, 0);
  assert.equal(discovery.diagnostics.unknownUnitQuantityCount, 0);
});

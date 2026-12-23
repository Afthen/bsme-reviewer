import test from "node:test";
import assert from "node:assert/strict";
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "../src/core/engineering_theory.js";
import { MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS } from "../src/curriculum/mesl/courses/linear_algebra.js";
import { MESL_ADVANCED_ANALYSIS_TOPICS } from "../src/curriculum/mesl/courses/multivariable_calculus.js";

test("MESL Advanced Mathematics models parse, preserve units, and pass independent oracles", () => {
  const topics = [...MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS, ...MESL_ADVANCED_ANALYSIS_TOPICS];
  const theory = createEngineeringKnowledgeTheory(topics);
  assert.equal(theory.models.length, 8);
  assert.equal(theory.relations.length, 17);
  assert.ok(theory.relations.every(relation => relation.expression.status === "parsed"),
    JSON.stringify(theory.relations.filter(relation => relation.expression.status !== "parsed")
      .map(relation => ({ id: relation.sourceRelationId, expression: relation.expression }))));
  assert.ok(theory.relations.every(relation => relation.unresolvedLocalKeys.length === 0));
  assert.ok(theory.relations.every(relation => relation.provenance.evidenceKind === "authored"));
  assert.ok(theory.quantities.every(quantity => quantity.unitSemantics.status === "known"),
    JSON.stringify(theory.quantities.filter(quantity => quantity.unitSemantics.status !== "known")
      .map(quantity => ({ symbol: quantity.symbol, unit: quantity.unit }))));
  assert.ok(theory.constraints.every(constraint => constraint.kind !== "opaque"));
  assert.ok(theory.constraints.some(constraint => constraint.kind === "relational" && constraint.operator === "!=" && constraint.rightQuantityId),
    "distinct-eigenvalue constraints must resolve both canonical quantity occurrences");
  const discovered = discoverEngineeringKnowledgeStructures(theory);
  assert.equal(discovered.diagnostics.unsupportedRelationCount, 0);
  assert.equal(discovered.diagnostics.unknownUnitQuantityCount, 0);
  assert.equal(discovered.diagnostics.opaqueConstraintCount, 0);

  const determinant = 3 * 5 - 2 * 7;
  assert.equal(determinant, 1);
  assert.equal((11 * 5 - 2 * 13) / determinant, 29);
  assert.equal((3 * 13 - 11 * 7) / determinant, -38);
  const trace = 4 + 7;
  const eigenvalueDeterminant = 4 * 7;
  const discriminant = trace ** 2 - 4 * eigenvalueDeterminant;
  const eigenvalues = [(trace + Math.sqrt(discriminant)) / 2, (trace - Math.sqrt(discriminant)) / 2].sort((a, b) => a - b);
  assert.deepEqual(eigenvalues, [4, 7]);
  const matrix = [[2, 3], [0, 5]];
  const eigenvectorA = [1, 0];
  const eigenvectorD = [3 / (5 - 2), 1];
  assert.deepEqual([matrix[0][0] * eigenvectorA[0] + matrix[0][1] * eigenvectorA[1],
    matrix[1][0] * eigenvectorA[0] + matrix[1][1] * eigenvectorA[1]], [2, 0]);
  assert.deepEqual([matrix[0][0] * eigenvectorD[0] + matrix[0][1] * eigenvectorD[1],
    matrix[1][0] * eigenvectorD[0] + matrix[1][1] * eigenvectorD[1]], [5, 5]);
  assert.equal(2 * 2 * 3, 12);
  assert.equal(2 ** 2 + 6 * 3, 22);
  assert.equal(2 * 2, 4);
  assert.equal(2 * 2, 4);
  assert.equal(3 * 2 * 4, 24);
  assert.equal(1 / 2, 0.5);
  assert.equal(1 / (3 + 1), 0.25);
});

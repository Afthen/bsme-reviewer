import test from "node:test";
import assert from "node:assert/strict";
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "../src/core/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment_engine.js";
import { MESL_ALGEBRA_TOPICS } from "../src/curriculum/mesl/algebra.js";

test("MESL algebra enters canonical knowledge as scoped, sourced relations", () => {
  const theory = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
  assert.equal(theory.models.length, 9);
  assert.equal(theory.quantities.length, 33);
  assert.equal(theory.relations.length, 11);
  assert.ok(theory.relations.every(relation => relation.expression.status === "parsed"));
  assert.ok(theory.relations.every(relation => relation.unresolvedLocalKeys.length === 0));
  assert.ok(theory.relations.every(relation => relation.provenance.evidenceKind === "authored"));
  assert.ok(theory.quantities.every(quantity => quantity.unitSemantics.status === "known"));
  assert.equal(theory.constraints.length, 11);
  assert.ok(theory.constraints.every(constraint => constraint.kind !== "opaque"));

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
  assert.equal(nonzeroDomains.length, 4);
  const discovery = discoverEngineeringKnowledgeStructures(theory);
  assert.equal(discovery.version, 1);
  assert.equal(discovery.diagnostics.unsupportedRelationCount, 0);
  assert.equal(discovery.diagnostics.opaqueConstraintCount, 0);
  assert.equal(discovery.diagnostics.unknownUnitQuantityCount, 0);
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

import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "../tests/helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment_engine.js";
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
  assert.equal(nonzeroDomains.length, 4);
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

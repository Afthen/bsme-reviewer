import test from "node:test";
import assert from "node:assert/strict";
import { createEngineeringKnowledgeTheory, discoverEngineeringKnowledgeStructures } from "../src/core/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment_engine.js";
import { MESL_STATISTICS_TOPICS } from "../src/curriculum/mesl/statistics.js";

test("MESL statistics and probability enter canonical knowledge with scoped, sourced laws", () => {
  const theory = createEngineeringKnowledgeTheory(MESL_STATISTICS_TOPICS);
  assert.equal(theory.models.length, 13);
  assert.equal(theory.quantities.length, 41);
  assert.equal(theory.relations.length, 13);
  assert.equal(theory.constraints.length, 25);
  assert.ok(theory.relations.every(relation => relation.expression.status === "parsed"));
  assert.ok(theory.relations.every(relation => relation.unresolvedLocalKeys.length === 0));
  assert.ok(theory.relations.every(relation => relation.provenance.evidenceKind === "authored"));
  assert.ok(theory.quantities.every(quantity => quantity.unitSemantics.status === "known"));
  assert.ok(theory.constraints.every(constraint => constraint.kind !== "opaque"));

  const independenceModel = theory.models.find(model => model.topicId === "mesl-probability-independence");
  assert.ok(independenceModel);
  const generated = createAssessmentEngine().generate(theory, {
    count: 1,
    kinds: ["conceptual-mcq"],
    seed: "mesl-probability-independence-v1",
    maxCompositionDepth: 0,
    maxCandidateEvaluations: 20,
    modelIds: [independenceModel.id]
  });
  assert.equal(generated.questions.length, 1);
  assert.equal(generated.questions[0]?.kind, "conceptual-mcq");
  assert.equal(generated.questions[0]?.knowledge.modelId, independenceModel.id);

  const discovery = discoverEngineeringKnowledgeStructures(theory);
  assert.equal(discovery.version, 1);
  assert.equal(discovery.diagnostics.unsupportedRelationCount, 0);
  assert.equal(discovery.diagnostics.opaqueConstraintCount, 0);
  assert.equal(discovery.diagnostics.unknownUnitQuantityCount, 0);
});

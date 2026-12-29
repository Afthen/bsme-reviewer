import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "../tests/helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment_engine.js";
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

  const projection = theory.models.find(model => model.topicId === "mesl-trig-inclined-member-projections");
  assert.ok(projection);
  const quantity = key => theory.quantities.find(item => item.modelId === projection.id && item.localKey === key);
  assert.equal(quantity("memberLength")?.dimensionLabel, "Length");
  assert.equal(quantity("memberLength")?.unit, "m");
  assert.equal(quantity("inclination")?.dimensionLabel, "Angle");
  assert.equal(quantity("inclination")?.unit, "rad");
  assert.equal(quantity("verticalProjection")?.dimensionLabel, "Length");
  assert.equal(quantity("horizontalProjection")?.dimensionLabel, "Length");
  const projectionRelations = theory.relations.filter(relation => relation.modelId === projection.id);
  assert.equal(projectionRelations.length, 2);
  assert.ok(projectionRelations.every(relation => relation.expression.status === "parsed" && relation.solverCapable));
  const generated = createAssessmentEngine().generate(createEngineeringKnowledgeTheory([
    MESL_TRIGONOMETRY_TOPICS.find(topic => topic.id === "mesl-trig-inclined-member-projections")
  ]), { count: 1, kinds: ["numerical-mcq"], seed: "mesl-inclined-member-projections-v1", maxCompositionDepth: 0, maxCandidateEvaluations: 40 });
  assert.equal(generated.questions.length, 1);
  assert.equal(generated.questions[0]?.kind, "numerical-mcq");
});

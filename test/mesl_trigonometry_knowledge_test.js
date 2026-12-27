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
});

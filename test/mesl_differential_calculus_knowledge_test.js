import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "../tests/helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/engineering_theory.js";
import { DIMENSIONS } from "../src/core/dimensions.js";
import { MESL_DIFFERENTIAL_CALCULUS_TOPICS } from "../src/curriculum/mesl/differential_calculus.js";

test("MESL differential calculus enters canonical knowledge with scoped rules and derivative units", () => {
 const theory=createEngineeringKnowledgeTheory(MESL_DIFFERENTIAL_CALCULUS_TOPICS);
 const d = assertCanonicalKnowledge(theory, {});
 const q=(topicId,key)=>{const m=theory.models.find(x=>x.topicId===topicId);return m?theory.quantities.find(x=>x.modelId===m.id&&x.localKey===key):undefined;};
 assert.equal(q("mesl-calculus-position-rate","dx")?.dimensionLabel,DIMENSIONS.LENGTH);
 assert.equal(q("mesl-calculus-position-rate","dt")?.dimensionLabel,DIMENSIONS.TIME);
 assert.equal(q("mesl-calculus-position-rate","v")?.dimensionLabel,DIMENSIONS.VELOCITY);
 assert.equal(q("mesl-calculus-position-rate","v")?.unit,"m/s");
 assert.equal(q("mesl-calculus-velocity-rate","a")?.dimensionLabel,DIMENSIONS.ACCELERATION);
 assert.equal(q("mesl-calculus-velocity-rate","a")?.unit,"m/s^2");
});

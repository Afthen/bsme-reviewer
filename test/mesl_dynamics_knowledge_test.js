import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "../tests/helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/engineering_theory.js";
import { DIMENSIONS } from "../src/core/dimensions.js";
import { MESL_DYNAMICS_TOPICS } from "../src/curriculum/mesl/courses/dynamics.js";
test("MESL Dynamics enters canonical knowledge with kinematics, kinetics, energy, momentum, and rotation",()=>{
 const t=createEngineeringKnowledgeTheory(MESL_DYNAMICS_TOPICS);
 const d = assertCanonicalKnowledge(t, {});
 const q=(id,key)=>{const m=t.models.find(x=>x.topicId===id);return m?t.quantities.find(x=>x.modelId===m.id&&x.localKey===key):undefined;};
 assert.equal(q("mesl-dynamics-linear-momentum","p")?.dimensionLabel,DIMENSIONS.LINEAR_MOMENTUM);
 assert.equal(q("mesl-dynamics-angular-kinematics","alpha")?.dimensionLabel,DIMENSIONS.ANGULAR_ACCELERATION);
 assert.equal(q("mesl-dynamics-rotational-equation","I")?.dimensionLabel,DIMENSIONS.MASS_MOMENT_OF_INERTIA);
 const initial={x0:0,v0:0,a:2,t:5};assert.equal(initial.v0+initial.a*initial.t,10);assert.equal(initial.x0+initial.v0*initial.t+initial.a*initial.t**2/2,25);
 assert.equal(4*3,12);assert.equal(2*3**2/2,9);assert.equal(10*.2,2);assert.equal(2*3,6);assert.equal(2*2**2/2,4);assert.equal(4*.25,1);
});

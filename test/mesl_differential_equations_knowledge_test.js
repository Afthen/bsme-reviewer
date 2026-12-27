import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "../tests/helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/engineering_theory.js";
import { MESL_DIFFERENTIAL_EQUATIONS_TOPICS } from "../src/curriculum/mesl/differential_equations.js";
test("MESL differential equations enter canonical knowledge with first/second-order forms and vibration models",()=>{
 const t=createEngineeringKnowledgeTheory(MESL_DIFFERENTIAL_EQUATIONS_TOPICS);
 const d = assertCanonicalKnowledge(t, {});
});

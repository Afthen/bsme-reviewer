import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "./helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { MESL_DIFFERENTIAL_EQUATIONS_TOPICS } from "../src/curriculum/mesl/differential_equations.js";
test("MESL differential equations enter canonical knowledge with first/second-order forms and vibration models", () => {
    const t = createEngineeringKnowledgeTheory(MESL_DIFFERENTIAL_EQUATIONS_TOPICS);
    const d = assertCanonicalKnowledge(t, {});
    for (const id of ["mesl-ode-second-order-homogeneous-form", "mesl-ode-characteristic-equation", "mesl-ode-vieta-characteristic-roots"]) {
        const topic = MESL_DIFFERENTIAL_EQUATIONS_TOPICS.find(item => item.id === id);
        assert.ok(topic?.constraints?.some(constraint => constraint.variable === "a" && constraint.nonzero === true));
        assert.ok(!topic?.constraints?.some(constraint => constraint.variable === "a" && constraint.positive === true));
    }
});

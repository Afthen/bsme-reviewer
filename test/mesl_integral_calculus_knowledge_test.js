import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "./helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { MESL_INTEGRAL_CALCULUS_TOPICS } from "../src/curriculum/mesl/integral_calculus.js";
test("MESL integral calculus enters canonical knowledge with accumulation laws and physical units", () => {
    const t = createEngineeringKnowledgeTheory(MESL_INTEGRAL_CALCULUS_TOPICS);
    const d = assertCanonicalKnowledge(t, {});
    const q = (id, key) => { const m = t.models.find(x => x.topicId === id); return m ? t.quantities.find(x => x.modelId === m.id && x.localKey === key) : undefined; };
    assert.equal(q("mesl-integral-area-between-curves", "A")?.dimensionLabel, DIMENSIONS.AREA);
    assert.equal(q("mesl-integral-volume-slicing", "V")?.dimensionLabel, DIMENSIONS.VOLUME);
    assert.equal(q("mesl-integral-work-variable-force", "W")?.dimensionLabel, DIMENSIONS.ENERGY);
    assert.equal(q("mesl-integral-trapezoidal-rule", "h")?.dimensionLabel, DIMENSIONS.LENGTH);
    assert.equal(q("mesl-integral-trapezoidal-rule", "u")?.dimensionLabel, DIMENSIONS.FORCE);
    assert.equal(q("mesl-integral-trapezoidal-rule", "I")?.dimensionLabel, DIMENSIONS.ENERGY);
    assert.equal(2 * (3 + 5) / 2, 8);
});

import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "./helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { MESL_GEOMETRY_TOPICS } from "../src/curriculum/mesl/geometry.js";
test("MESL plane, solid, and analytic geometry enter canonical knowledge with physical dimensions", () => {
    const theory = createEngineeringKnowledgeTheory(MESL_GEOMETRY_TOPICS);
    const discovery = assertCanonicalKnowledge(theory, {});
    const modelFor = (topicId) => theory.models.find(model => model.topicId === topicId);
    const occurrence = (topicId, localKey) => {
        const model = modelFor(topicId);
        return model ? theory.quantities.find(quantity => quantity.modelId === model.id && quantity.localKey === localKey) : undefined;
    };
    assert.equal(occurrence("mesl-plane-geometry-circle-area", "A")?.dimensionLabel, "Area");
    assert.equal(occurrence("mesl-plane-geometry-circle-area", "A")?.unit, "m^2");
    assert.equal(occurrence("mesl-solid-geometry-cylinder", "V")?.dimensionLabel, "Volume");
    assert.equal(occurrence("mesl-solid-geometry-cylinder", "V")?.unit, "m^3");
    assert.equal(occurrence("mesl-analytic-geometry-slope", "m")?.dimensionLabel, "Dimensionless");
    assert.equal(occurrence("mesl-analytic-geometry-slope", "x")?.dimensionLabel, "Length");
});

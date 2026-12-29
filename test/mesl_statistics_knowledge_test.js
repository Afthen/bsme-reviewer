import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "./helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment/assessment_engine.js";
import { MESL_STATISTICS_TOPICS } from "../src/curriculum/mesl/statistics.js";
test("MESL statistics and probability enter canonical knowledge with scoped, sourced laws", () => {
    const theory = createEngineeringKnowledgeTheory(MESL_STATISTICS_TOPICS);
    const discovery = assertCanonicalKnowledge(theory, {});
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
});

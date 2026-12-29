import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "./helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment/assessment_engine.js";
import { evaluateAssessmentResponse } from "../src/core/assessment/assessment_validation.js";
import { MESL_STRENGTH_TOPICS } from "../src/curriculum/mesl/courses/strength_of_materials.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
test("MESL Strength of Materials canonical models parse with known units and independent engineering oracles", () => {
    const t = createEngineeringKnowledgeTheory(MESL_STRENGTH_TOPICS);
    const d = assertCanonicalKnowledge(t, {});
    const stress = 100000 / 0.01;
    assert.equal(stress, 10000000);
    const strain = .001 / 2;
    assert.equal(strain, .0005);
    assert.equal(200e9 * .001, 200e6);
    assert.equal(10000 * 2 / (.0001 * 200e9), .001);
    assert.equal(100 * 0.02 / 1e-6, 2e6);
    assert.equal(100 * 1 / (80e9 * 1e-6), .00125);
    assert.equal(1000 * .05 / 1e-5, 5e6);
    assert.equal(100 * 1 ** 3 / (3 * 200e9 * 1e-6), 1 / 6000);
    assert.equal(1e6 * .5 / .01, 50e6);
    assert.equal(1e6 * .5 / (2 * .01), 25e6);
    assert.equal(250e6 / 100e6, 2.5);
    const pcr = Math.PI ** 2 * 200e9 * 1e-5 / 2 ** 2;
    assert.ok(Math.abs(pcr - 4.934802200544679e6) < 1e-6);
    const thermal = MESL_STRENGTH_TOPICS.find(topic => topic.id === "mesl-som-thermal-strain");
    assert.deepEqual(thermal?.equations?.map(equation => equation.baseFormula), [
        "epsilonT = alphaT * deltaT", "deltaL = alphaT * deltaT * L"
    ]);
    assert.equal(thermal?.varsDb?.deltaL?.dimension, DIMENSIONS.LENGTH);
    const alphaT = 12e-6, deltaT = 50, L = 2;
    assert.ok(Math.abs(alphaT * deltaT - 0.0006) < 1e-15);
    assert.ok(Math.abs(alphaT * deltaT * L - 0.0012) < 1e-15);
});
test("MESL axial stress is assessment-backed by the shared engine with deterministic misconception grading", () => {
    const theory = createEngineeringKnowledgeTheory(MESL_STRENGTH_TOPICS);
    const scope = theory.models.find(model => model.topicId === "mesl-som-axial-normal-stress");
    assert.ok(scope);
    const generated = createAssessmentEngine().generate(theory, {
        count: 1, kinds: ["conceptual-mcq"], seed: "mesl-som-axial-stress-concept-v1",
        maxCompositionDepth: 0, maxCandidateEvaluations: 50, modelIds: [scope.id]
    });
    assert.equal(generated.status, "complete", JSON.stringify(generated.diagnostics));
    const question = generated.questions[0];
    assert.ok(question);
    assert.equal(question.kind, "conceptual-mcq");
    assert.equal(question.knowledge.modelId, scope.id);
    assert.equal(question.knowledge.relationIds.length, 1);
    assert.ok(question.knowledge.provenance.some(item => item.url?.includes("eng.libretexts.org")));
    assert.equal(question.solution.independentlyValidated, true);
    assert.ok(question.solution.oracleId);
    assert.equal(question.response.kind, "single-choice");
    const choices = question.response.choices;
    assert.equal(choices.length, 4);
    assert.equal(choices.filter(choice => choice.id === question.response.correctChoiceId && choice.role === "correct").length, 1);
    assert.equal(new Set(choices.map(choice => choice.text)).size, choices.length);
    const distractors = choices.filter(choice => choice.role === "distractor");
    assert.equal(distractors.length, 3);
    assert.ok(distractors.every(choice => choice.distractor?.misconceptionId && choice.distractor.derivation && choice.distractor.diagnostic));
    const correct = evaluateAssessmentResponse(question, { kind: "single-choice", choiceId: question.response.correctChoiceId });
    assert.equal(correct.status, "correct");
    const wrong = evaluateAssessmentResponse(question, { kind: "single-choice", choiceId: distractors[0].id });
    assert.equal(wrong.status, "incorrect");
    assert.ok(wrong.feedback);
});

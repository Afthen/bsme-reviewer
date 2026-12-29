import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "./helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment/assessment_engine.js";
import { evaluateAssessmentResponse } from "../src/core/assessment/assessment_validation.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { MESL_STATICS_TOPICS } from "../src/curriculum/mesl/courses/statics.js";
import { dotProduct3, crossProduct3 } from "../src/core/physics/vector3.js";
test("MESL Statics enters canonical knowledge with force, moment, equilibrium, friction, and section-property units", () => {
    const t = createEngineeringKnowledgeTheory(MESL_STATICS_TOPICS);
    const d = assertCanonicalKnowledge(t, {});
    const q = (id, key) => { const m = t.models.find(x => x.topicId === id); return m ? t.quantities.find(x => x.modelId === m.id && x.localKey === key) : undefined; };
    assert.equal(q("mesl-statics-planar-equilibrium", "sumM")?.dimensionLabel, DIMENSIONS.TORQUE);
    assert.equal(q("mesl-statics-uniform-distributed-load", "w")?.dimensionLabel, DIMENSIONS.FORCE_PER_LENGTH);
    assert.equal(q("mesl-statics-uniform-distributed-load", "w")?.unit, "N/m");
    assert.equal(q("mesl-statics-composite-area-centroid", "A1")?.dimensionLabel, DIMENSIONS.AREA);
    assert.equal(q("mesl-statics-center-of-mass", "m1")?.dimensionLabel, DIMENSIONS.MASS);
    assert.equal(q("mesl-statics-rectangular-area-moments", "Ix")?.dimensionLabel, DIMENSIONS.SECOND_MOMENT_OF_AREA);
    assert.equal(q("mesl-statics-rectangular-area-moments", "Ix")?.unit, "m^4");
    assert.equal(q("mesl-statics-vector-dot-product", "W")?.dimensionLabel, DIMENSIONS.ENERGY);
    assert.equal(q("mesl-statics-vector-dot-product", "W")?.unit, "J");
    assert.equal(q("mesl-statics-vector-cross-product", "Mx")?.dimensionLabel, DIMENSIONS.TORQUE);
    assert.equal(q("mesl-statics-vector-cross-product", "Mx")?.unit, "N*m");
    const dotTopic = MESL_STATICS_TOPICS.find(topic => topic.id === "mesl-statics-vector-dot-product");
    const crossTopic = MESL_STATICS_TOPICS.find(topic => topic.id === "mesl-statics-vector-cross-product");
    assert.equal(dotTopic?.equations?.[0]?.baseFormula, "W = Fx * dx + Fy * dy + Fz * dz");
    assert.deepEqual(crossTopic?.equations?.map(equation => equation.baseFormula), [
        "Mx = ry * Fz - rz * Fy", "My = rz * Fx - rx * Fz", "Mz = rx * Fy - ry * Fx"
    ]);
    const beam = { P: 1000, L: 4, a: 1 };
    const RB = beam.P * beam.a / beam.L;
    const RA = beam.P - RB;
    assert.equal(RA, 750);
    assert.equal(RB, 250);
});
test("MESL moment of force is assessment-backed by the shared engine with misconception provenance", () => {
    const theory = createEngineeringKnowledgeTheory(MESL_STATICS_TOPICS);
    const scope = theory.models.find(model => model.topicId === "mesl-statics-moment-of-force");
    assert.ok(scope);
    const generated = createAssessmentEngine().generate(theory, {
        count: 1, kinds: ["conceptual-mcq"], seed: "mesl-statics-moment-of-force-v1",
        maxCompositionDepth: 0, maxCandidateEvaluations: 50, modelIds: [scope.id]
    });
    assert.equal(generated.status, "complete", JSON.stringify(generated.diagnostics));
    const question = generated.questions[0];
    assert.ok(question);
    assert.equal(question.knowledge.modelId, scope.id);
    assert.equal(question.solution.independentlyValidated, true);
    assert.ok(question.knowledge.provenance.some(item => item.url?.includes("openstax.org")));
    assert.equal(question.response.kind, "single-choice");
    assert.equal(question.response.choices.filter(choice => choice.id === question.response.correctChoiceId && choice.role === "correct").length, 1);
    assert.equal(new Set(question.response.choices.map(choice => choice.text)).size, question.response.choices.length);
    const distractors = question.response.choices.filter(choice => choice.role === "distractor");
    assert.equal(distractors.length, 3);
    assert.ok(distractors.every(choice => choice.distractor?.misconceptionId && choice.distractor.derivation));
    assert.equal(evaluateAssessmentResponse(question, { kind: "single-choice", choiceId: question.response.correctChoiceId }).status, "correct");
    assert.equal(evaluateAssessmentResponse(question, { kind: "single-choice", choiceId: distractors[0].id }).status, "incorrect");
});
test("two-member truss joint includes known external load and admits an independent nonzero equilibrium solution", () => {
    const topic = MESL_STATICS_TOPICS.find(item => item.id === "mesl-statics-truss-joint-two-members");
    assert.ok(topic);
    assert.deepEqual(topic.equations?.map(equation => equation.baseFormula), [
        "F1 * cos(theta1) + F2 * cos(theta2) + Px = 0",
        "F1 * sin(theta1) + F2 * sin(theta2) + Py = 0"
    ]);
    assert.equal(topic.varsDb?.Px?.dimension, DIMENSIONS.FORCE);
    assert.equal(topic.varsDb?.Py?.unit, "N");
    const theta1 = 0, theta2 = Math.PI / 2, Px = -300, Py = -400;
    const a = Math.cos(theta1), b = Math.cos(theta2), c = Math.sin(theta1), d = Math.sin(theta2);
    const determinant = a * d - b * c;
    assert.notEqual(determinant, 0);
    const rhsX = -Px, rhsY = -Py;
    const F1 = (rhsX * d - b * rhsY) / determinant;
    const F2 = (a * rhsY - rhsX * c) / determinant;
    assert.ok(Math.abs(F1 - 300) < 1e-10);
    assert.ok(Math.abs(F2 - 400) < 1e-10);
    assert.ok(Math.abs(F1 * a + F2 * b + Px) < 1e-10);
    assert.ok(Math.abs(F1 * c + F2 * d + Py) < 1e-10);
});
test("3D vector dot/cross primitives satisfy independent numerical and algebraic oracles", () => {
    const a = { x: 1, y: 2, z: 3 };
    const b = { x: 4, y: -5, z: 6 };
    assert.equal(dotProduct3(a, b), 12);
    assert.deepEqual(crossProduct3(a, b), { x: 27, y: 6, z: -13 });
    assert.equal(dotProduct3(a, b), dotProduct3(b, a));
    assert.deepEqual(crossProduct3(b, a), { x: -27, y: -6, z: 13 });
    const cross = crossProduct3(a, b);
    assert.equal(dotProduct3(cross, a), 0);
    assert.equal(dotProduct3(cross, b), 0);
    assert.ok(Object.isFrozen(cross));
    assert.deepEqual(a, { x: 1, y: 2, z: 3 });
    assert.deepEqual(b, { x: 4, y: -5, z: 6 });
    const zero = { x: 0, y: 0, z: 0 };
    assert.equal(dotProduct3(zero, a), 0);
    assert.deepEqual(crossProduct3(zero, a), zero);
    assert.equal(dotProduct3({ x: 3, y: 4, z: 0 }, { x: 2, y: 0, z: 5 }), 6);
    assert.deepEqual(crossProduct3({ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 }), { x: -3, y: 6, z: -3 });
    assert.throws(() => dotProduct3({ x: Number.NaN, y: 0, z: 0 }, a), TypeError);
    assert.throws(() => crossProduct3({ x: 1e308, y: 1e308, z: 1e308 }, { x: -1e308, y: 1e308, z: 1e308 }), RangeError);
});

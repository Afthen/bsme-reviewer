import test from "node:test";
import assert from "node:assert/strict";
import { assertCanonicalKnowledge } from "./helpers/mesl_knowledge_invariants.js";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { createAssessmentEngine } from "../src/core/assessment/assessment_engine.js";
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
    const vertical = theory.models.find(model => model.topicId === "mesl-trig-inclined-member-vertical-projection");
    const horizontal = theory.models.find(model => model.topicId === "mesl-trig-inclined-member-horizontal-projection");
    assert.ok(vertical && horizontal);
    const quantity = (model, key) => theory.quantities.find(item => item.modelId === model.id && item.localKey === key);
    for (const model of [vertical, horizontal]) {
        assert.equal(quantity(model, "memberLength")?.dimensionLabel, "Length");
        assert.equal(quantity(model, "memberLength")?.unit, "m");
        assert.equal(quantity(model, "inclination")?.dimensionLabel, "Angle");
        assert.equal(quantity(model, "inclination")?.unit, "rad");
    }
    assert.equal(quantity(vertical, "verticalProjection")?.dimensionLabel, "Length");
    assert.equal(quantity(vertical, "verticalProjection")?.unit, "m");
    assert.equal(quantity(horizontal, "horizontalProjection")?.dimensionLabel, "Length");
    assert.equal(quantity(horizontal, "horizontalProjection")?.unit, "m");
    const projectionRelations = theory.relations.filter(relation => relation.modelId === vertical.id || relation.modelId === horizontal.id);
    assert.equal(projectionRelations.length, 2);
    assert.ok(projectionRelations.every(relation => relation.expression.status === "parsed" && relation.solverCapable));
    const memberLength = 10;
    const inclination = Math.PI / 6;
    assert.ok(Math.abs(memberLength * Math.sin(inclination) - 5) < 1e-12);
    assert.ok(Math.abs(memberLength * Math.cos(inclination) - 5 * Math.sqrt(3)) < 1e-12);
    const projectionTopics = MESL_TRIGONOMETRY_TOPICS.filter(topic => topic.id === "mesl-trig-inclined-member-vertical-projection" ||
        topic.id === "mesl-trig-inclined-member-horizontal-projection");
    const projectionTheory = createEngineeringKnowledgeTheory(projectionTopics);
    const generated = createAssessmentEngine().generate(projectionTheory, {
        count: 2, kinds: ["numerical-mcq"], seed: "mesl-inclined-member-projections-v1",
        maxCompositionDepth: 0, maxCandidateEvaluations: 40
    });
    assert.equal(generated.questions.length, 2);
    assert.ok(generated.questions.every(question => question.kind === "numerical-mcq" && question.solution.independentlyValidated));
    assert.ok(generated.questions.every(question => question.solution.oracleId === "inclined-member-trigonometric-projection-oracle-v1"));
    const verticalRelation = projectionTheory.relations.find(relation => relation.sourceRelationId === "inclined-member-vertical-projection");
    const horizontalRelation = projectionTheory.relations.find(relation => relation.sourceRelationId === "inclined-member-horizontal-projection");
    const verticalQuestion = generated.questions.find(question => question.solution.steps.some(step => step.relationId === verticalRelation?.id));
    const horizontalQuestion = generated.questions.find(question => question.solution.steps.some(step => step.relationId === horizontalRelation?.id));
    assert.ok(verticalQuestion && horizontalQuestion);
    const correctValue = question => Number.parseFloat(question.response.choices.find(choice => choice.id === question.response.correctChoiceId)?.text ?? "NaN");
    assert.ok(Math.abs(correctValue(verticalQuestion) - 5) < 1e-9);
    assert.ok(Math.abs(correctValue(horizontalQuestion) - 5 * Math.sqrt(3)) < 1e-4);
    for (const question of [verticalQuestion, horizontalQuestion]) {
        assert.equal(question.response.choices.filter(choice => choice.role === "distractor").length, 3);
        assert.ok(question.premise.assumptions.some(assumption => assumption.includes("strictly between zero and pi/2")));
        assert.ok(question.premise.constraints.length >= 2);
    }
    // Independent geometric invariant: the two orthogonal projections must
    // reconstruct the original member length over the admitted first-quadrant domain.
    for (const length of [0.1, 1, 3.5, 10, 125]) {
        for (const angle of [0.01, Math.PI / 12, Math.PI / 6, Math.PI / 4, Math.PI / 3, Math.PI / 2 - 0.01]) {
            const verticalProjection = length * Math.sin(angle);
            const horizontalProjection = length * Math.cos(angle);
            assert.ok(verticalProjection > 0 && horizontalProjection > 0);
            assert.ok(Math.abs(verticalProjection ** 2 + horizontalProjection ** 2 - length ** 2) <= 1e-11 * Math.max(1, length ** 2));
            assert.ok(Math.abs(verticalProjection / horizontalProjection - Math.tan(angle)) < 1e-11);
        }
    }
});

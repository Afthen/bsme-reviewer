import test from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "../src/topics/index.js";
import { generateProblem } from "../src/core/problem/problem_gen.js";
import { withSeededRandom } from "./matrix_helpers.js";
import { createAssessmentEngine } from "../src/core/assessment/assessment_engine.js";
import { createAssessmentRuntime, evaluateGeneratedProblemOracle, evaluateGeneratedProblemTrace, generateAssessmentBatch } from "../src/core/assessment/assessment_runtime.js";
import { createEngineeringKnowledgeTheory } from "../src/core/knowledge/engineering_theory.js";
import { toGeneratedMcqSets, toAuthoredMcqSets } from "../src/mcq/assessment_adapter.js";
import { buildAuthoredAlgebraCandidateQuestions, buildAuthoredAlgebraQuestions } from "../src/core/assessment/assessment_authored_algebra.js";
import { validateAuthoredAssessmentQuestion } from "../src/core/assessment/assessment_authoring.js";
import { MESL_ALGEBRA_TOPICS } from "../src/curriculum/mesl/algebra.js";
import { MESL_STATICS_TOPICS } from "../src/curriculum/mesl/courses/statics.js";
import { MCQ_MANIFEST, hasMcqSet, loadMcqSet } from "../src/mcq/index.js";
import { evaluateAssessmentResponse } from "../src/core/assessment/assessment_validation.js";
import { buildSessionItems } from "../src/mcq/engine.js";
import { discoverProportionalityModels } from "../src/core/assessment/proportionality_discovery.js";
import { adaptGeneratedProblemToAssessment, createGeneratedProblemAssessment, buildProportionalityAssessmentDraft, createProportionalityAssessment, createProportionalityConceptualAssessment, createProportionalityScenarioAssessment, createStructuredMultiStepAssessment, generateProportionalityAssessment } from "../src/core/assessment/assessment_generation.js";
function assertAssessmentInvariants(question) {
    assert.ok(question.id);
    assert.ok(question.prompt.stem.trim().length > 0);
    assert.ok(question.generation.seed);
    assert.ok(question.generation.selectedModelIds.length > 0);
    assert.ok(question.generation.candidateModelIds.length > 0);
    assert.ok(question.generation.selectedModelIds.every(id => question.generation.candidateModelIds.includes(id)));
    assert.ok(question.knowledge.provenance.length > 0);
    assert.ok(question.premise.facts.length > 0);
    assert.ok(question.premise.facts.every(fact => fact.provenance.length > 0));
    assert.ok(question.solution.oracleId);
    const quantityIds = new Set(question.knowledge.quantityIds);
    const relationIds = new Set(question.knowledge.relationIds);
    const stepIds = new Set(question.solution.steps.map(step => step.id));
    assert.equal(stepIds.size, question.solution.steps.length);
    for (const [index, step] of question.solution.steps.entries()) {
        assert.ok(relationIds.has(step.relationId));
        assert.ok(quantityIds.has(step.targetQuantityId));
        assert.ok(step.inputQuantityIds.every(id => quantityIds.has(id)));
        for (const dependency of step.dependsOn) {
            assert.ok(stepIds.has(dependency));
            const dependencyIndex = question.solution.steps.findIndex(candidate => candidate.id === dependency);
            assert.ok(dependencyIndex >= 0 && dependencyIndex < index, "solution dependencies must form an ordered acyclic derivation");
        }
    }
    assert.equal(question.solution.independentlyValidated, true);
    assert.ok(question.solution.steps.length > 0);
    assert.ok(question.solution.finalQuantityIds.length > 0);
    assert.ok(question.solution.finalQuantityIds.every(id => quantityIds.has(id)));
    if (question.response.kind === "single-choice") {
        const choices = question.response.choices;
        assert.equal(choices.length, 4);
        assert.equal(new Set(choices.map(choice => choice.id)).size, 4);
        assert.equal(new Set(choices.map(choice => choice.text)).size, 4);
        assert.equal(choices.filter(choice => choice.role === "correct").length, 1);
        assert.equal(choices.filter(choice => choice.role === "distractor").length, 3);
        assert.equal(choices.filter(choice => choice.id === question.response.correctChoiceId && choice.role === "correct").length, 1);
        assert.ok(choices.filter(choice => choice.role === "distractor").every(choice => choice.distractor?.misconceptionId && choice.distractor.diagnostic && choice.distractor.derivation));
    }
    else if (question.response.kind === "numeric") {
        assert.ok(Number.isFinite(question.response.expectedValue));
        assert.ok(question.response.unit.trim().length > 0);
        assert.ok(Number.isFinite(question.response.absoluteTolerance) && question.response.absoluteTolerance >= 0);
        assert.ok(Number.isFinite(question.response.relativeTolerance) && question.response.relativeTolerance >= 0);
        assert.ok(quantityIds.has(question.response.targetQuantityId));
    }
}
const provenance = [{
        modelId: "motor-model",
        sourceEntityId: "power-law",
        sourceField: "equation",
        evidenceKind: "authored"
    }];
function draft(overrides = {}) {
    return {
        id: "assessment:power-ratio",
        difficulty: "intermediate",
        prompt: {
            stem: "How does power change when speed doubles and resistance halves?",
            context: [],
            instructions: ["Apply the governing proportionality law."],
            targetQuantityIds: ["power"]
        },
        premise: {
            id: "premise:power-ratio",
            version: 1,
            facts: [{
                    id: "given:speed",
                    role: "given",
                    text: "Speed doubles.",
                    quantityId: "speed",
                    value: 2,
                    unit: "rpm",
                    provenance
                }],
            assumptions: [],
            constraints: [],
            sourceModelIds: ["motor-model"],
            seed: "seed-001"
        },
        solution: {
            steps: [{
                    id: "step:power",
                    relationId: "power-law",
                    targetQuantityId: "power",
                    inputQuantityIds: ["speed", "resistance"],
                    explanation: "Apply the direct square and inverse resistance exponents.",
                    dependsOn: []
                }],
            finalQuantityIds: ["power"],
            oracleId: "independent-power-oracle-v1",
            independentlyValidated: true
        },
        knowledge: {
            modelId: "motor-model",
            quantityIds: ["speed", "resistance", "power"],
            relationIds: ["power-law"],
            constraintIds: [],
            conceptIds: ["mechanical-power"],
            provenance
        },
        generation: {
            generatorVersion: "assessment-v1",
            seed: "seed-001",
            candidateModelIds: ["motor-model"],
            selectedModelIds: ["motor-model"],
            selectedRelationIds: ["power-law"],
            discoveryVersion: 1,
            compositionId: null,
            rejectedCandidates: []
        },
        model: {
            id: "power-law",
            dependentQuantityId: "power",
            relationId: "power-law",
            factors: [
                { quantityId: "speed", exponentNumerator: 2, exponentDenominator: 1 },
                { quantityId: "resistance", exponentNumerator: -1, exponentDenominator: 1 }
            ],
            changes: [
                { quantityId: "speed", factor: 2 },
                { quantityId: "resistance", factor: 0.5 }
            ]
        },
        ...overrides
    };
}
test("one proportionality draft constructs a complete shared MCQ question", () => {
    const question = createProportionalityAssessment(draft(), "single-choice");
    assert.notEqual(question, null);
    assert.equal(question?.kind, "proportionality");
    assert.equal(question?.reasoning.kind, "proportionality");
    assert.equal(question?.reasoning.expectedOutputFactor, 8);
    assert.equal(question?.response.kind, "single-choice");
    if (question?.response.kind !== "single-choice")
        return;
    assert.equal(question.response.choices.length, 4);
    assert.equal(question.response.choices.filter(choice => choice.role === "correct").length, 1);
    assert.equal(question.response.choices.find(choice => choice.role === "correct")?.text, "increases to 8× its original value");
});
test("the same proportionality draft constructs a numeric response without changing truth", () => {
    const question = createProportionalityAssessment(draft(), "numeric");
    assert.notEqual(question, null);
    assert.equal(question?.response.kind, "numeric");
    if (question?.response.kind !== "numeric")
        return;
    assert.equal(question.response.expectedValue, 8);
    assert.equal(question.response.targetQuantityId, "power");
    assert.equal(question.response.unit, "ratio");
    assert.equal(question.solution.oracleId, "independent-power-oracle-v1");
});
test("question construction requires an independent oracle", () => {
    const candidate = draft();
    candidate.solution.independentlyValidated = false;
    assert.equal(createProportionalityAssessment(candidate, "numeric"), null);
});
test("question construction requires knowledge, generation, and premise provenance to agree", () => {
    const missingRelation = draft();
    missingRelation.knowledge.relationIds = [];
    assert.equal(createProportionalityAssessment(missingRelation, "numeric"), null);
    const wrongSeed = draft();
    wrongSeed.generation.seed = "other-seed";
    assert.equal(createProportionalityAssessment(wrongSeed, "numeric"), null);
    const missingModel = draft();
    missingModel.generation.candidateModelIds = [];
    assert.equal(createProportionalityAssessment(missingModel, "numeric"), null);
});
test("MCQ construction fails closed when the law cannot produce three distinct distractors", () => {
    const candidate = draft();
    candidate.model = {
        id: "linear",
        dependentQuantityId: "power",
        relationId: "power-law",
        factors: [{ quantityId: "speed", exponentNumerator: 1, exponentDenominator: 1 }],
        changes: [{ quantityId: "speed", factor: 1 }]
    };
    candidate.knowledge.quantityIds = ["speed", "power"];
    candidate.solution.steps[0].inputQuantityIds = ["speed"];
    assert.notEqual(createProportionalityAssessment(candidate, "numeric"), null);
    assert.equal(createProportionalityAssessment(candidate, "single-choice"), null);
});
function generatedProblem(overrides = {}) {
    return {
        topicId: "pump",
        title: "Pump power",
        statement: "A pump delivers a specified flow against a specified head. Determine its hydraulic power.",
        solution: [{
                id: "step:pump-power",
                eqId: "pump-power",
                masteryId: "pump-power",
                targetVar: "power",
                inputVars: ["flow", "head"],
                principle: "Hydraulic power is proportional to flow rate and head.",
                application: "Multiply the flow rate by the specific weight and head.",
                expectedVal: 1200,
                parentIndices: []
            }],
        equations: [{ id: "pump-power", nodes: ["power", "flow", "head"] }],
        solverRelations: [{ id: "pump-power", nodes: ["power", "flow", "head"] }],
        system: { power: 1200, flow: 0.02, head: 6, _u: { power: "W", flow: "m³/s", head: "m" } },
        varsDb: { power: { unit: "W" }, flow: { unit: "m³/s" }, head: { unit: "m" } },
        givens: ["flow", "head"],
        targets: ["power"],
        goalVar: "power",
        ...overrides
    };
}
function generatedContext(overrides = {}) {
    return {
        difficulty: "intermediate",
        knowledge: {
            modelId: "pump",
            quantityIds: ["flow", "head", "power"],
            relationIds: ["pump-power"],
            constraintIds: [],
            conceptIds: ["hydraulic-power"],
            provenance: [{ modelId: "pump", sourceEntityId: "pump-power", sourceField: "equation", evidenceKind: "authored" }]
        },
        generation: {
            generatorVersion: "problem-gen-v1",
            seed: "seed-001",
            candidateModelIds: ["pump"],
            selectedModelIds: ["pump"],
            selectedRelationIds: ["pump-power"],
            discoveryVersion: 1,
            compositionId: null,
            rejectedCandidates: []
        },
        oracleId: "pump-system-oracle-v1",
        oracleExpectedValue: 1200,
        assumptions: ["Steady incompressible flow."],
        constraints: [],
        ...overrides
    };
}
test("existing generated numerical problems adapt into the shared word-problem question model", () => {
    const question = adaptGeneratedProblemToAssessment(generatedProblem(), generatedContext());
    assert.notEqual(question, null);
    assert.equal(question?.kind, "word-problem");
    assert.equal(question?.response.kind, "numeric");
    if (question?.response.kind !== "numeric")
        return;
    assert.equal(question.response.expectedValue, 1200);
    assert.equal(question.response.unit, "W");
    assert.equal(question.solution.independentlyValidated, true);
    assert.equal(question.solution.oracleId, "pump-system-oracle-v1");
    assert.equal(question.premise.facts.length, 2);
    assert.equal(question.solution.steps[0]?.relationId, "pump-power");
});
test("generated problem adapter reports the first violated question-contract invariant", () => {
    const problem = generatedProblem();
    delete problem.goalVar;
    problem.targets = [];
    const result = createGeneratedProblemAssessment(problem, generatedContext());
    assert.equal(result.status, "rejected");
    if (result.status === "rejected") {
        assert.equal(result.reason, "generated problem has no goalVar or target quantity");
    }
});
test("generated problem adapter requires a separately supplied physical oracle result", () => {
    const context = generatedContext({ oracleExpectedValue: 1199 });
    assert.equal(adaptGeneratedProblemToAssessment(generatedProblem(), context), null);
    const missingOracle = generatedContext();
    delete missingOracle.oracleExpectedValue;
    assert.equal(adaptGeneratedProblemToAssessment(generatedProblem(), missingOracle), null);
});
test("generated problem adapter rejects solver truth that disagrees with the physical system oracle", () => {
    const problem = generatedProblem();
    problem.solution[0].expectedVal = 1199;
    assert.equal(adaptGeneratedProblemToAssessment(problem, generatedContext()), null);
});
test("generated problem adapter requires explicit units and source relations", () => {
    const missingUnit = generatedProblem();
    delete missingUnit.varsDb.flow.unit;
    delete missingUnit.system._u.flow;
    assert.equal(adaptGeneratedProblemToAssessment(missingUnit, generatedContext()), null);
    const missingRelation = generatedContext();
    missingRelation.knowledge.relationIds = [];
    assert.equal(adaptGeneratedProblemToAssessment(generatedProblem(), missingRelation), null);
});
test("generated problem adapter rejects invalid or forward solution dependencies", () => {
    const problem = generatedProblem();
    problem.solution[0].parentIndices = [1];
    assert.equal(adaptGeneratedProblemToAssessment(problem, generatedContext()), null);
});
test("generated problem adapter maps dependencies by original solver step index after filtering", () => {
    const problem = generatedProblem({
        solution: [
            {
                id: "step:flow",
                stepIdx: 2,
                eqId: "flow-law",
                masteryId: "flow-law",
                targetVar: "flow",
                inputVars: ["head"],
                principle: "Determine the flow quantity.",
                application: "Apply the flow relation.",
                expectedVal: 0.02,
                parentIndices: []
            },
            {
                id: "step:power",
                stepIdx: 5,
                eqId: "pump-power",
                masteryId: "pump-power",
                targetVar: "power",
                inputVars: ["flow"],
                principle: "Determine the power quantity.",
                application: "Apply the power relation.",
                expectedVal: 1200,
                parentIndices: [2]
            }
        ],
        equations: [{ id: "flow-law" }, { id: "pump-power" }],
        solverRelations: [{ id: "flow-law" }, { id: "pump-power" }],
        system: {
            power: 1200,
            flow: 0.02,
            head: 6,
            _u: { power: "W", flow: "m³/s", head: "m" }
        },
        varsDb: {
            power: { unit: "W" },
            flow: { unit: "m³/s" },
            head: { unit: "m" }
        },
        givens: ["head"],
        targets: ["power"],
        goalVar: "power"
    });
    const base = generatedContext();
    const context = generatedContext({
        knowledge: {
            ...base.knowledge,
            quantityIds: ["head", "flow", "power"],
            relationIds: ["flow-law", "pump-power"]
        },
        generation: {
            ...base.generation,
            selectedRelationIds: ["flow-law", "pump-power"]
        }
    });
    const question = adaptGeneratedProblemToAssessment(problem, context);
    assert.ok(question);
    assert.deepEqual(question.solution.steps.map(step => step.dependsOn), [
        [],
        ["step:flow"]
    ]);
});
test("generated cross-subject composition is anchored to selected source models", () => {
    const problem = generatedProblem({ topicId: "composition:pump-motor" });
    const base = generatedContext();
    const context = generatedContext({
        knowledge: { ...base.knowledge, modelId: "composition:pump-motor" },
        generation: {
            ...base.generation,
            candidateModelIds: ["pump", "motor"],
            selectedModelIds: ["pump", "motor"],
            compositionId: "composition:pump-motor"
        }
    });
    const question = adaptGeneratedProblemToAssessment(problem, context);
    assert.notEqual(question, null);
    assert.deepEqual(question?.premise.sourceModelIds, ["pump", "motor"]);
});
function proportionalityPremiseContext(overrides = {}) {
    const base = draft();
    return {
        difficulty: base.difficulty,
        knowledge: base.knowledge,
        generation: base.generation,
        oracleId: "independent-proportionality-oracle-v1",
        oracleExpectedOutputFactor: 8,
        quantityLabels: {
            speed: "shaft speed",
            resistance: "electrical resistance",
            power: "mechanical power"
        },
        assumptions: ["Steady operating conditions."],
        constraints: [],
        ...overrides
    };
}
test("proportionality premise generation creates deterministic, source-anchored conditions", () => {
    const model = draft().model;
    const context = proportionalityPremiseContext();
    const first = buildProportionalityAssessmentDraft(model, context);
    const second = buildProportionalityAssessmentDraft(model, context);
    assert.notEqual(first, null);
    assert.deepEqual(first, second);
    assert.match(first?.prompt.stem ?? "", /shaft speed increases to 2×/);
    assert.match(first?.prompt.stem ?? "", /electrical resistance decreases to 0.5×/);
    assert.equal(first?.premise.facts.length, 2);
    assert.equal(first?.premise.facts.every(fact => fact.role === "condition" && fact.provenance.length > 0), true);
    assert.equal(first?.solution.steps.length, 2);
});
test("proportionality premise generator emits MCQ and numeric modes from the same validated model", () => {
    const model = draft().model;
    const context = proportionalityPremiseContext();
    const mcq = generateProportionalityAssessment(model, context, "single-choice");
    const numeric = generateProportionalityAssessment(model, context, "numeric");
    assert.notEqual(mcq, null);
    assert.notEqual(numeric, null);
    assert.equal(mcq?.reasoning.expectedOutputFactor, numeric?.reasoning.expectedOutputFactor);
    assert.equal(mcq?.response.kind, "single-choice");
    assert.equal(numeric?.response.kind, "numeric");
    if (mcq?.response.kind === "single-choice")
        assert.equal(mcq.response.choices.length, 4);
    if (numeric?.response.kind === "numeric")
        assert.equal(numeric.response.expectedValue, 8);
});
test("proportionality premise generation rejects oracle disagreement and missing quantity labels", () => {
    const model = draft().model;
    assert.equal(buildProportionalityAssessmentDraft(model, proportionalityPremiseContext({ oracleExpectedOutputFactor: 7 })), null);
    assert.equal(buildProportionalityAssessmentDraft(model, proportionalityPremiseContext({ quantityLabels: { speed: "shaft speed", power: "power" } })), null);
});
test("proportionality premise generation rejects scenarios with no changed input", () => {
    const model = draft().model;
    model.changes = model.changes.map(change => ({ ...change, factor: 1 }));
    assert.equal(buildProportionalityAssessmentDraft(model, proportionalityPremiseContext({ oracleExpectedOutputFactor: 1 })), null);
});
function proportionalityConceptualContext(independentQuantityId = "speed", overrides = {}) {
    const base = draft();
    return {
        difficulty: base.difficulty,
        knowledge: base.knowledge,
        generation: base.generation,
        oracleId: "validated-relation-source-v1",
        relationValidated: true,
        independentQuantityId,
        quantityLabels: {
            speed: "shaft speed",
            resistance: "electrical resistance",
            power: "mechanical power"
        },
        assumptions: [],
        constraints: [],
        ...overrides
    };
}
test("relation-derived conceptual MCQ states direct proportionality and exponent", () => {
    const question = createProportionalityConceptualAssessment(draft().model, proportionalityConceptualContext("speed"));
    assert.notEqual(question, null);
    assert.equal(question?.kind, "conceptual-mcq");
    assert.equal(question?.reasoning.kind, "conceptual");
    assert.equal(question?.response.kind, "single-choice");
    if (question?.response.kind !== "single-choice")
        return;
    assert.equal(question.response.choices.length, 4);
    assert.equal(question.response.choices.filter(choice => choice.role === "correct").length, 1);
    assert.equal(question.response.choices.find(choice => choice.role === "correct")?.text, "mechanical power is directly proportional to shaft speed squared");
    assert.equal(question.response.choices.filter(choice => choice.role === "distractor" && choice.distractor?.diagnostic && choice.distractor.derivation).length, 3);
});
test("relation-derived conceptual MCQ handles inverse dependence", () => {
    const question = createProportionalityConceptualAssessment(draft().model, proportionalityConceptualContext("resistance"));
    assert.notEqual(question, null);
    if (question?.response.kind !== "single-choice")
        return;
    assert.equal(question.response.choices.find(choice => choice.role === "correct")?.text, "mechanical power is inversely proportional to electrical resistance");
});
test("conceptual MCQ generation fails closed without validated relation evidence or quantity labels", () => {
    const model = draft().model;
    assert.equal(createProportionalityConceptualAssessment(model, proportionalityConceptualContext("speed", { relationValidated: false })), null);
    assert.equal(createProportionalityConceptualAssessment(model, proportionalityConceptualContext("speed", { quantityLabels: { speed: "shaft speed" } })), null);
});
test("scenario MCQ grades a concrete operating change against an independent oracle", () => {
    const question = createProportionalityScenarioAssessment(draft().model, {
        ...proportionalityConceptualContext("speed"),
        scenarioTitle: "motor power transmission",
        scenarioChangeFactor: 2,
        oracleExpectedOutputFactor: 4,
        assumptionIds: ["assumption:constant-resistance"]
    });
    assert.ok(question);
    assert.equal(question.kind, "scenario-mcq");
    assert.equal(question.reasoning.kind, "scenario");
    assert.equal(question.reasoning.compositionId, null);
    assert.equal(question.reasoning.assumptionIds[0], "assumption:constant-resistance");
    assert.ok(question.reasoning.scenarioId.startsWith("scenario:"));
    assert.match(question.prompt.stem, /changes by a factor of 2/);
    assertAssessmentInvariants(question);
    if (question.response.kind !== "single-choice")
        return;
    assert.equal(question.response.choices.find(choice => choice.role === "correct")?.text, "mechanical power becomes 4 times its original value.");
});
test("scenario MCQ fails closed when its independent oracle disagrees", () => {
    const question = createProportionalityScenarioAssessment(draft().model, {
        ...proportionalityConceptualContext("speed"),
        scenarioTitle: "motor power transmission",
        scenarioChangeFactor: 2,
        oracleExpectedOutputFactor: 8,
        assumptionIds: []
    });
    assert.equal(question, null);
});
test("real generated problem output adapts into the shared question model", async () => {
    const topic = await loadTopic("powerplant_design_open_feedwater_heater");
    assert.notEqual(topic, null);
    if (!topic)
        return;
    const problem = withSeededRandom(3, () => generateProblem(topic, () => 0.5, { mode: "SI" }));
    assert.notEqual(problem, null);
    if (!problem)
        return;
    const relationIds = [...new Set(problem.solution
            .map(step => step.eqId ?? step.masteryId)
            .filter(id => typeof id === "string" && id.length > 0))];
    const quantityIds = [...new Set([
            ...Object.keys(problem.varsDb),
            ...problem.givens,
            ...(problem.targets ?? []),
            ...problem.solution.flatMap(step => [
                step.targetVar,
                ...(step.inputVars ?? []),
                ...(step.nodes ?? [])
            ].filter(id => typeof id === "string" && id.length > 0))
        ])];
    const sourceEquations = problem.equations.length > 0 ? problem.equations : problem.solverRelations;
    const provenance = sourceEquations
        .filter(equation => typeof equation.id === "string" && equation.id.length > 0)
        .map(equation => ({
        modelId: problem.topicId,
        sourceEntityId: equation.id,
        sourceField: "equation",
        evidenceKind: "authored"
    }));
    assert.ok(relationIds.length > 0);
    assert.ok(provenance.length > 0);
    const knowledge = {
        modelId: problem.topicId,
        quantityIds,
        relationIds,
        constraintIds: [],
        conceptIds: [topic.id],
        provenance
    };
    const generation = {
        generatorVersion: "problem-gen-v1",
        seed: "integration-seed-3",
        candidateModelIds: [problem.topicId],
        selectedModelIds: [problem.topicId],
        selectedRelationIds: relationIds,
        discoveryVersion: 1,
        compositionId: null,
        rejectedCandidates: []
    };
    const question = adaptGeneratedProblemToAssessment(problem, {
        difficulty: "intermediate",
        knowledge,
        generation,
        oracleId: `${problem.topicId}:system-oracle`,
        oracleExpectedValue: problem.system[problem.goalVar],
        absoluteTolerance: 1e-6,
        relativeTolerance: 1e-6
    });
    assert.notEqual(question, null);
    assert.equal(question?.kind, "word-problem");
    assert.equal(question?.response.kind, "numeric");
});
function motorVars() {
    return {
        P: { name: "Mechanical power", symbol: "P", unit: "W", dimension: "power" },
        T: { name: "Torque", symbol: "T", unit: "N·m", dimension: "torque" },
        n: { name: "Shaft speed", symbol: "n", unit: "rad/s", dimension: "angular velocity" },
        R: { name: "Resistance", symbol: "R", unit: "1", dimension: "dimensionless" }
    };
}
function topicInput(id = "motor", formula = "P = T * n^2 / R") {
    return {
        id,
        title: id === "motor" ? "Motor power relations" : "Hydraulic relations",
        subject: id === "motor" ? "Powerplant Design" : "Fluid Mechanics",
        category: "Engineering relations",
        varsDb: id === "motor" ? motorVars() : {
            W: { name: "Hydraulic power", symbol: "W", unit: "W", dimension: "power" },
            Q: { name: "Volumetric flow", symbol: "Q", unit: "m³/s", dimension: "volume-flow" },
            H: { name: "Head", symbol: "H", unit: "m", dimension: "length" }
        },
        equations: [{
                id: id === "motor" ? "power-law" : "fluid-power",
                name: id === "motor" ? "Motor power law" : "Hydraulic power law",
                baseFormula: formula,
                nodes: id === "motor" ? ["P", "T", "n", "R"] : ["W", "Q", "H"],
                solverCapable: true,
                provenance: {
                    modelId: id,
                    sourceEntityId: id === "motor" ? "power-law" : "fluid-power",
                    sourceField: "equations",
                    evidenceKind: "authored",
                    description: "Authored source equation used by the deterministic test fixture."
                }
            }]
    };
}
function engineRequest(overrides = {}) {
    return {
        count: 5,
        kinds: ["conceptual-mcq", "numerical-mcq", "proportionality"],
        difficulty: ["intermediate"],
        seed: "assessment-engine-seed-01",
        maxCompositionDepth: 2,
        maxCandidateEvaluations: 50,
        ...overrides
    };
}
test("runtime relation discovery extracts rational monomial exponents from normalized equation ASTs", () => {
    const theory = createEngineeringKnowledgeTheory([topicInput()]);
    const relation = theory.relations.find(item => item.sourceRelationId === "power-law");
    assert.ok(relation);
    assert.equal(relation.expression.status, "parsed");
    const discovered = discoverProportionalityModels(relation);
    assert.equal(discovered.length, 1);
    const model = discovered[0];
    assert.ok(model);
    const localKeyById = new Map(theory.quantities.map(quantity => [quantity.id, quantity.localKey]));
    const exponents = Object.fromEntries(model.factors.map(factor => [
        localKeyById.get(factor.quantityId),
        `${factor.exponentNumerator}/${factor.exponentDenominator}`
    ]));
    assert.deepEqual(exponents, { R: "-1/1", T: "1/1", n: "2/1" });
    assert.equal(model.dependentQuantityId, theory.quantities.find(quantity => quantity.localKey === "P")?.id);
});
test("runtime relation discovery rejects sums instead of inventing proportionality laws", () => {
    const theory = createEngineeringKnowledgeTheory([topicInput("motor", "P = T + n")]);
    const relation = theory.relations.find(item => item.sourceRelationId === "power-law");
    assert.ok(relation);
    assert.deepEqual(discoverProportionalityModels(relation), []);
});
test("shared assessment engine generates conceptual, scenario, numerical MCQ, and numeric proportionality modes", () => {
    const theory = createEngineeringKnowledgeTheory([topicInput()]);
    const engine = createAssessmentEngine();
    const result = engine.generate(theory, engineRequest({
        count: 4,
        kinds: ["conceptual-mcq", "scenario-mcq", "numerical-mcq", "proportionality"]
    }));
    assert.equal(result.status, "complete");
    assert.equal(result.questions.length, 4);
    assert.deepEqual(new Set(result.questions.map(question => question.kind)), new Set([
        "conceptual-mcq", "scenario-mcq", "numerical-mcq", "proportionality"
    ]));
    const mcqs = result.questions.filter(question => question.kind === "conceptual-mcq" || question.kind === "scenario-mcq" || question.kind === "numerical-mcq");
    for (const question of mcqs) {
        assert.equal(question.response.kind, "single-choice");
        if (question.response.kind === "single-choice") {
            assert.equal(question.response.choices.length, 4);
            assert.equal(question.response.choices.filter(choice => choice.role === "correct").length, 1);
            assert.equal(question.response.choices.filter(choice => choice.role === "distractor" && choice.distractor?.misconceptionId &&
                choice.distractor.diagnostic && choice.distractor.derivation).length, 3);
        }
    }
    const numeric = result.questions.find(question => question.kind === "proportionality");
    const scenario = result.questions.find(question => question.kind === "scenario-mcq");
    assert.equal(numeric?.response.kind, "numeric");
    assert.equal(scenario?.reasoning.kind, "scenario");
    assert.equal(scenario?.reasoning.compositionId, null);
    assert.ok(scenario?.reasoning.scenarioId.startsWith("scenario:"));
    assert.ok(scenario?.prompt.stem.includes("changes by a factor of 2"));
    assert.ok(result.questions.every(question => question.solution.independentlyValidated));
    const projected = toGeneratedMcqSets(result, theory).flatMap(set => set.questions);
    assert.ok(projected.some(question => question.assessment?.kind === "scenario-mcq"));
    for (const question of result.questions)
        assertAssessmentInvariants(question);
});
test("shared response evaluator grades units, MCQ identity, symbolic forms, structured fields, and fail-closed states", () => {
    const theory = createEngineeringKnowledgeTheory([topicInput()]);
    const baseQuestion = createAssessmentEngine().generate(theory, engineRequest({ count: 1 })).questions[0];
    assert.ok(baseQuestion);
    const numericQuestion = {
        ...baseQuestion,
        response: {
            kind: "numeric",
            targetQuantityId: "P",
            expectedValue: 5,
            unit: "W",
            absoluteTolerance: 1e-8,
            relativeTolerance: 1e-8
        }
    };
    assert.equal(evaluateAssessmentResponse(numericQuestion, { kind: "numeric", value: 0.005, unit: "kW" }).status, "correct");
    assert.equal(evaluateAssessmentResponse(numericQuestion, { kind: "numeric", value: 6, unit: "W" }).status, "incorrect");
    assert.equal(evaluateAssessmentResponse(numericQuestion, { kind: "numeric", value: 5, unit: "unknown-unit" }).status, "invalid");
    assert.equal(evaluateAssessmentResponse(numericQuestion, { kind: "free-response", text: "explain your derivation" }).status, "invalid");
    const symbolicQuestion = {
        ...baseQuestion,
        response: {
            kind: "structured",
            fields: [{
                    id: "law",
                    label: "Governing relation",
                    response: {
                        kind: "symbolic",
                        targetQuantityId: "P",
                        canonicalExpression: "T * n",
                        equivalentForms: ["n*T"]
                    }
                }]
        }
    };
    assert.equal(evaluateAssessmentResponse(symbolicQuestion, { kind: "structured", fields: { law: { kind: "symbolic", expression: "n · T" } } }).status, "correct");
    assert.equal(evaluateAssessmentResponse(symbolicQuestion, { kind: "structured", fields: { law: { kind: "symbolic", expression: "T + n" } } }).status, "unsupported");
    const commandBoundaryQuestion = {
        ...symbolicQuestion,
        response: { kind: "structured", fields: [{
                    id: "law", label: "Governing relation",
                    response: { kind: "symbolic", targetQuantityId: "P", canonicalExpression: "\\leftarrow", equivalentForms: [] }
                }] }
    };
    assert.equal(evaluateAssessmentResponse(commandBoundaryQuestion, {
        kind: "structured", fields: { law: { kind: "symbolic", expression: "\\leftarrow" } }
    }).status, "correct", "unknown TeX commands sharing a recognized command prefix must remain intact");
    assert.equal(evaluateAssessmentResponse(symbolicQuestion, {
        kind: "structured",
        fields: { law: { kind: "symbolic", expression: "\\left( n \\cdot T \\right)" } }
    }).status, "correct", "balanced LaTeX grouping and multiplication commands normalize without regex");
    assert.equal(evaluateAssessmentResponse({
        ...symbolicQuestion,
        response: { kind: "structured", fields: [{
                    id: "law", label: "Governing relation",
                    response: { kind: "symbolic", targetQuantityId: "P", canonicalExpression: "n*T)+(x", equivalentForms: [] }
                }] }
    }, {
        kind: "structured",
        fields: { law: { kind: "symbolic", expression: "(n*T)+(x)" } }
    }).status, "unsupported", "outer grouping is removed only when it encloses the complete expression");
    const structuredQuestion = {
        ...baseQuestion,
        response: {
            kind: "structured",
            fields: [
                {
                    id: "power",
                    label: "Power",
                    response: {
                        kind: "numeric",
                        targetQuantityId: "P",
                        expectedValue: 5,
                        unit: "W",
                        absoluteTolerance: 1e-8,
                        relativeTolerance: 1e-8
                    }
                },
                {
                    id: "law",
                    label: "Governing relation",
                    response: {
                        kind: "symbolic",
                        targetQuantityId: "P",
                        canonicalExpression: "T*n",
                        equivalentForms: ["n*T"]
                    }
                }
            ]
        }
    };
    const structuredSubmission = {
        kind: "structured",
        fields: {
            power: { kind: "numeric", value: 5, unit: "W" },
            law: { kind: "symbolic", expression: "n*T" }
        }
    };
    assert.equal(evaluateAssessmentResponse(structuredQuestion, structuredSubmission).status, "correct");
    assert.equal(evaluateAssessmentResponse(structuredQuestion, {
        kind: "structured",
        fields: { power: { kind: "numeric", value: 5, unit: "W" } }
    }).status, "invalid");
    assert.equal(evaluateAssessmentResponse(structuredQuestion, {
        kind: "structured",
        fields: { ...structuredSubmission.fields, unexpected: { kind: "numeric", value: 1 } }
    }).status, "invalid");
});
function multiStepTopicInput() {
    const base = topicInput();
    return {
        ...base,
        varsDb: {
            ...base.varsDb,
            M: { name: "Torque-speed intermediate power", symbol: "M", unit: "W", dimension: "power" }
        },
        equations: [
            {
                id: "torque-speed",
                name: "Torque-speed product",
                baseFormula: "M = T * n",
                nodes: ["M", "T", "n"],
                solverCapable: true,
                provenance: {
                    modelId: "motor",
                    sourceEntityId: "torque-speed",
                    sourceField: "equations",
                    evidenceKind: "authored",
                    description: "Independent first-stage engineering relation."
                }
            },
            {
                id: "power-law",
                name: "Motor output power",
                baseFormula: "P = M / R",
                nodes: ["P", "M", "R"],
                solverCapable: true,
                provenance: {
                    modelId: "motor",
                    sourceEntityId: "power-law",
                    sourceField: "equations",
                    evidenceKind: "authored",
                    description: "Independent second-stage engineering relation."
                }
            }
        ]
    };
}
function multiStepProblem(topicId) {
    return {
        topicId,
        title: "Two-stage motor power",
        statement: "A motor transmits torque at a given shaft speed, then its intermediate power is adjusted by a resistance factor. Determine the final output power.",
        solution: [
            {
                id: "step:torque-speed",
                eqId: "torque-speed",
                masteryId: "torque-speed",
                targetVar: "M",
                inputVars: ["T", "n"],
                principle: "The first stage forms the torque-speed product.",
                application: "Multiply torque by shaft speed.",
                expectedVal: 20,
                rhsExpr: "T * n",
                parentIndices: []
            },
            {
                id: "step:output-power",
                eqId: "power-law",
                masteryId: "power-law",
                targetVar: "P",
                inputVars: ["M", "R"],
                principle: "The second stage adjusts the intermediate power.",
                application: "Divide the intermediate power by the resistance factor.",
                expectedVal: 5,
                rhsExpr: "M / R",
                parentIndices: [0]
            }
        ],
        equations: [{ id: "torque-speed", baseFormula: "M = T * n" }, { id: "power-law", baseFormula: "P = M / R" }],
        solverRelations: [{ id: "torque-speed", baseFormula: "M = T * n" }, { id: "power-law", baseFormula: "P = M / R" }],
        system: { P: 5, M: 20, T: 10, n: 2, R: 4, _u: { P: "W", M: "W", T: "N·m", n: "rad/s", R: "1" } },
        varsDb: {
            ...motorVars(),
            M: { name: "Intermediate power", symbol: "M", unit: "W", dimension: "power" }
        },
        givens: ["T", "n", "R"],
        targets: ["P"],
        goalVar: "P"
    };
}
test("the shared generator emits a multi-step MCQ from independently validated multi-relation problem evidence", () => {
    const theory = createEngineeringKnowledgeTheory([multiStepTopicInput()]);
    const engine = createAssessmentEngine({
        problemProvider: {
            generate(_knowledge, model) {
                const problem = multiStepProblem(model.topicId);
                return {
                    problem,
                    topic: { id: model.topicId, title: "Motor system" },
                    generationMode: "single-topic",
                    sourceModelIds: [model.topicId],
                    compositionId: null,
                    oracleId: "two-stage-motor-oracle-v1",
                    oracleExpectedValue: 5,
                    absoluteTolerance: 1e-8,
                    relativeTolerance: 1e-8
                };
            }
        }
    });
    const result = engine.generate(theory, engineRequest({
        count: 1,
        kinds: ["multi-step-mcq"]
    }));
    assert.equal(result.status, "complete");
    const question = result.questions[0];
    assert.equal(question?.kind, "multi-step-mcq");
    assert.equal(question?.response.kind, "single-choice");
    assert.equal(question?.solution.steps.length, 2);
    assert.equal(question?.solution.independentlyValidated, true);
    assertAssessmentInvariants(question);
    if (question?.response.kind !== "single-choice")
        return;
    assert.equal(question.response.choices.length, 4);
    assert.equal(question.response.choices.filter(choice => choice.role === "correct").length, 1);
    assert.equal(question.response.choices.filter(choice => choice.role === "distractor").length, 3);
    assert.equal(question.response.choices.find(choice => choice.role === "correct")?.text, "5 W");
    const generatedArtifact = result.artifacts.find(artifact => artifact.questionId === question.id);
    assert.ok(generatedArtifact);
    assert.equal(generatedArtifact.question.id, question.id);
    assert.equal(generatedArtifact.problem.assessmentQuestion.id, question.id);
    const projected = toGeneratedMcqSets(result, theory);
    assert.equal(projected.reduce((total, set) => total + set.questions.length, 0), 1);
    assert.equal(projected[0]?.questions[0]?.assessment?.kind, "multi-step-mcq");
    const correctChoice = question.response.choices.find(choice => choice.role === "correct");
    assert.ok(correctChoice);
    assert.equal(evaluateAssessmentResponse(question, { kind: "single-choice", choiceId: correctChoice.id }).status, "correct");
    const wrongChoice = question.response.choices.find(choice => choice.role === "distractor");
    assert.ok(wrongChoice);
    assert.equal(evaluateAssessmentResponse(question, { kind: "single-choice", choiceId: wrongChoice.id }).status, "incorrect");
    const generatedSet = projected[0];
    const generatedItem = generatedSet?.questions[0];
    assert.ok(generatedSet && generatedItem);
    const sessionItem = buildSessionItems([{
            setId: generatedSet.id,
            setTitle: generatedSet.title,
            baseUrl: null,
            item: generatedItem,
            seen: 0,
            mastery: 0
        }])[0];
    assert.ok(sessionItem);
    assert.equal(sessionItem.options["ABCD".indexOf(sessionItem.answer)], correctChoice.text);
});
test("structured multi-step generation independently validates every intermediate and grades each learner field", () => {
    const theory = createEngineeringKnowledgeTheory([multiStepTopicInput()]);
    const engine = createAssessmentEngine({
        problemProvider: {
            generate(_knowledge, model) {
                const problem = multiStepProblem(model.topicId);
                const oracleStepValues = evaluateGeneratedProblemTrace(problem);
                assert.deepEqual(oracleStepValues, { M: 20, P: 5 });
                const invalidTrace = evaluateGeneratedProblemTrace({
                    ...problem,
                    solution: problem.solution.map((step, index) => index === 0 ? { ...step, expectedVal: 21 } : step)
                });
                assert.equal(invalidTrace, null, "the independent replay must reject a mismatched intermediate oracle");
                return {
                    problem,
                    topic: { id: model.topicId, title: "Motor system" },
                    generationMode: "single-topic",
                    sourceModelIds: [model.topicId],
                    compositionId: null,
                    oracleId: "two-stage-motor-oracle-v1",
                    oracleExpectedValue: oracleStepValues?.P ?? Number.NaN,
                    oracleStepValues: oracleStepValues ?? {},
                    absoluteTolerance: 1e-8,
                    relativeTolerance: 1e-8
                };
            }
        }
    });
    const result = engine.generate(theory, engineRequest({ count: 1, kinds: ["structured-multi-step"] }));
    assert.equal(result.status, "complete", JSON.stringify(result.diagnostics));
    const question = result.questions[0];
    assert.ok(question);
    assert.equal(question.kind, "structured-multi-step");
    assert.equal(question.response.kind, "structured");
    assert.equal(question.solution.independentlyValidated, true);
    const numericFields = question.response.fields.filter(field => field.response.kind === "numeric");
    const equationField = question.response.fields.find(field => field.response.kind === "selection");
    assert.equal(numericFields.length, 2);
    assert.ok(equationField, "the generated structured response must include an anchored governing-equation decision");
    assert.deepEqual(numericFields.map(field => field.response.expectedValue), [20, 5]);
    assertAssessmentInvariants(question);
    const partial = evaluateAssessmentResponse(question, {
        kind: "structured",
        fields: {
            "step:step:torque-speed": { kind: "numeric", value: 20, unit: "W" },
            "step:step:output-power": { kind: "numeric", value: 4, unit: "W" },
            "decision:governing-equation": { kind: "selection", optionId: equationField.response.correctOptionId }
        }
    });
    assert.equal(partial.status, "partial");
    assert.equal(partial.score, 2 / 3);
    assert.deepEqual(partial.fieldResults?.map(field => field.isCorrect), [true, false, true]);
    const complete = evaluateAssessmentResponse(question, {
        kind: "structured",
        fields: {
            "step:step:torque-speed": { kind: "numeric", value: 20, unit: "W" },
            "step:step:output-power": { kind: "numeric", value: 5, unit: "W" },
            "decision:governing-equation": { kind: "selection", optionId: equationField.response.correctOptionId }
        }
    });
    assert.equal(complete.status, "correct");
    assert.equal(complete.score, 1);
    const wrongDecision = evaluateAssessmentResponse(question, {
        kind: "structured",
        fields: {
            "step:step:torque-speed": { kind: "numeric", value: 20, unit: "W" },
            "step:step:output-power": { kind: "numeric", value: 5, unit: "W" },
            "decision:governing-equation": {
                kind: "selection",
                optionId: equationField.response.options.find(option => option.id !== equationField.response.correctOptionId).id
            }
        }
    });
    assert.equal(wrongDecision.status, "partial");
    assert.equal(wrongDecision.score, 2 / 3);
    const allWrong = evaluateAssessmentResponse(question, {
        kind: "structured",
        fields: {
            "step:step:torque-speed": { kind: "numeric", value: 10, unit: "W" },
            "step:step:output-power": { kind: "numeric", value: 2, unit: "W" },
            "decision:governing-equation": {
                kind: "selection",
                optionId: equationField.response.options.find(option => option.id !== equationField.response.correctOptionId).id
            }
        }
    });
    assert.equal(allWrong.status, "incorrect");
    assert.equal(allWrong.score, 0);
});
test("unified MCQ projection preserves the full typed assessment and evidence", () => {
    const theory = createEngineeringKnowledgeTheory([topicInput()]);
    const result = createAssessmentEngine().generate(theory, engineRequest({ count: 3 }));
    const sets = toGeneratedMcqSets(result, theory);
    assert.equal(sets.length, 1);
    assert.equal(sets[0]?.isGenerated, true);
    assert.equal(sets[0]?.questions.length, 2);
    for (const item of sets[0]?.questions ?? []) {
        assert.ok(item.assessment);
        assert.ok(item.explanation?.includes("Independent oracle:"));
        assert.equal(item.id, item.assessment.id);
    }
});
test("assessment generation is deterministic for the same theory, request, and seed", () => {
    const theory = createEngineeringKnowledgeTheory([topicInput()]);
    const engine = createAssessmentEngine();
    const first = engine.generate(theory, engineRequest({ count: 5 }));
    const second = engine.generate(theory, engineRequest({ count: 5 }));
    assert.deepEqual(first.questions.map(question => ({ id: question.id, stem: question.prompt.stem })), second.questions.map(question => ({ id: question.id, stem: question.prompt.stem })));
});
function singleTopicProblem(topicId, varsDb = motorVars()) {
    return {
        topicId,
        title: "Motor output power",
        statement: "A motor transmits torque at a given shaft speed through a defined resistance factor. Determine its output power.",
        solution: [{
                id: "step:motor-power",
                eqId: "power-law",
                masteryId: "power-law",
                targetVar: "P",
                inputVars: ["T", "n", "R"],
                principle: "Power follows the governing motor relation.",
                application: "Substitute the supplied torque, speed, and resistance factor.",
                expectedVal: 10,
                parentIndices: []
            }],
        equations: [{ id: "power-law" }],
        solverRelations: [{ id: "power-law" }],
        system: { P: 10, T: 10, n: 2, R: 4, _u: { P: "W", T: "N·m", n: "rad/s", R: "1" } },
        varsDb,
        givens: ["T", "n", "R"],
        targets: ["P"],
        goalVar: "P"
    };
}
test("shared assessment engine adapts generated word problems through an injected provider", () => {
    const theory = createEngineeringKnowledgeTheory([topicInput()]);
    const engine = createAssessmentEngine({
        problemProvider: {
            generate(_knowledge, model) {
                const problem = singleTopicProblem(model.topicId);
                return {
                    problem,
                    topic: { id: model.topicId, title: "Motor system" },
                    generationMode: "single-topic",
                    sourceModelIds: [model.topicId],
                    compositionId: null,
                    oracleId: "motor-system-oracle-v1",
                    oracleExpectedValue: problem.system.T * (problem.system.n ** 2) / problem.system.R,
                    absoluteTolerance: 1e-8,
                    relativeTolerance: 1e-8
                };
            }
        }
    });
    const result = engine.generate(theory, engineRequest({ count: 1, kinds: ["word-problem"] }));
    assert.equal(result.status, "complete");
    assert.equal(result.questions[0]?.kind, "word-problem");
    assert.equal(result.questions[0]?.response.kind, "numeric");
});
test("shared assessment engine preserves cross-subject composition provenance for word problems", () => {
    const motor = topicInput("motor");
    const hydraulics = topicInput("hydraulics", "W = Q * H");
    const auxiliary = topicInput("auxiliary", "W = Q * H");
    const theory = createEngineeringKnowledgeTheory([motor, hydraulics, auxiliary]);
    const compositeId = "composition:motor-hydraulics";
    const compositeProblem = {
        topicId: compositeId,
        title: "Integrated fluid-driven motor",
        statement: "A fluid system supplies hydraulic power to a motor. Determine the resulting output power.",
        solution: [
            {
                id: "step:hydraulic-power",
                eqId: "fluid-power",
                targetVar: "W",
                inputVars: ["Q", "H"],
                principle: "Hydraulic power depends on flow and head.",
                application: "Determine the power supplied by the fluid.",
                expectedVal: 5,
                parentIndices: []
            },
            {
                id: "step:combined-power",
                eqId: "combined-power",
                targetVar: "P",
                inputVars: ["W", "n"],
                principle: "The motor converts the supplied power through its operating relation.",
                application: "Combine the hydraulic input with the motor speed factor.",
                expectedVal: 10,
                parentIndices: [0]
            }
        ],
        equations: [{ id: "fluid-power" }, { id: "combined-power" }],
        solverRelations: [{ id: "fluid-power" }, { id: "combined-power" }],
        system: {
            P: 10, W: 5, Q: 1, H: 5, n: 2,
            _u: { P: "W", W: "W", Q: "m³/s", H: "m", n: "rad/s" }
        },
        varsDb: {
            ...motorVars(),
            W: { name: "Hydraulic input power", symbol: "W", unit: "W", dimension: "power" },
            Q: { name: "Volumetric flow", symbol: "Q", unit: "m³/s", dimension: "volume-flow" },
            H: { name: "Head", symbol: "H", unit: "m", dimension: "length" }
        },
        givens: ["Q", "H", "n"],
        targets: ["P"],
        goalVar: "P"
    };
    const engine = createAssessmentEngine({
        problemProvider: {
            generate(_knowledge, model, req) {
                assert.equal(req.maxCompositionDepth, 2);
                if (model.topicId !== "motor")
                    return null;
                return {
                    problem: compositeProblem,
                    topic: { id: compositeId, title: "Integrated fluid-driven motor" },
                    generationMode: "cross-subject",
                    sourceModelIds: ["motor", "hydraulics"],
                    compositionId: compositeId,
                    oracleId: "integrated-system-oracle-v1",
                    oracleExpectedValue: compositeProblem.system.Q * compositeProblem.system.H * compositeProblem.system.n
                };
            }
        }
    });
    const result = engine.generate(theory, engineRequest({ count: 1, kinds: ["word-problem"] }));
    assert.equal(result.status, "complete");
    const question = result.questions[0];
    assert.equal(question?.kind, "word-problem");
    assert.equal(question?.generation.compositionId, compositeId);
    assert.ok(question);
    if (!question)
        return;
    assertAssessmentInvariants(question);
    assert.deepEqual(question?.generation.candidateModelIds, ["auxiliary", "hydraulics", "motor"]);
    assert.deepEqual(question?.generation.selectedModelIds, ["hydraulics", "motor"]);
    assert.deepEqual(question?.premise.sourceModelIds, ["hydraulics", "motor"]);
    assert.equal(result.artifacts.length, 1);
    assert.equal(result.artifacts[0]?.generationMode, "cross-subject");
    assert.equal(result.artifacts[0]?.topic.id, compositeId);
});
test("assessment engine reports unsupported modes without fabricating questions", () => {
    const theory = createEngineeringKnowledgeTheory([topicInput("motor", "P = T + n")]);
    const engine = createAssessmentEngine();
    const result = engine.generate(theory, engineRequest({ count: 2, kinds: ["adaptive-case"] }));
    assert.equal(result.status, "unavailable");
    assert.ok(result.diagnostics.some(item => item.code === "NO_STRATEGY_REGISTERED"));
});
test("assessment engine preserves the cause when a generated-problem provider fails", () => {
    const theory = createEngineeringKnowledgeTheory([topicInput()]);
    const engine = createAssessmentEngine({
        problemProvider: {
            generate() {
                throw new Error("deterministic generator failure");
            }
        }
    });
    const result = engine.generate(theory, engineRequest({
        count: 1,
        kinds: ["word-problem"]
    }));
    assert.ok(result.diagnostics.some(item => item.code === "PROBLEM_PROVIDER_FAILED" &&
        item.message.includes("deterministic generator failure")));
});
test("the early-end Study seed produces an independently validated word problem", async () => {
    const topic = await loadTopic("shafting_rigidity_deflection");
    assert.ok(topic);
    if (!topic)
        return;
    const runtime = createAssessmentRuntime({
        topics: [topic],
        options: { mode: "SI", crossSubjectChance: 0.35 }
    });
    const result = generateAssessmentBatch(runtime, engineRequest({
        count: 1,
        kinds: ["word-problem"],
        seed: "study-seed-sqimii:1:0:shafting_rigidity_deflection:problem",
        maxCompositionDepth: 2,
        maxCandidateEvaluations: 1
    }));
    assert.equal(result.status, "complete", JSON.stringify(result.diagnostics));
    assert.equal(result.artifacts.length, 1);
    assert.equal(result.questions[0]?.solution.independentlyValidated, true);
});
test("assessment runtime validates word problems by independently replaying premise equations", async () => {
    const topic = await loadTopic("powerplant_design_open_feedwater_heater");
    assert.ok(topic);
    if (!topic)
        return;
    const runtime = createAssessmentRuntime({
        topics: [topic],
        options: { mode: "SI", crossSubjectChance: 0 }
    });
    const result = generateAssessmentBatch(runtime, engineRequest({
        count: 1,
        kinds: ["word-problem"],
        seed: "runtime-integration-seed-01"
    }));
    assert.equal(result.status, "complete");
    assert.equal(result.questions.length, 1);
    assert.equal(result.questions[0]?.kind, "word-problem");
    assert.equal(result.questions[0]?.solution.independentlyValidated, true);
    const generatedQuestion = result.questions[0];
    assert.ok(generatedQuestion);
    if (!generatedQuestion)
        return;
    assertAssessmentInvariants(generatedQuestion);
    assert.equal(result.artifacts.length, 1);
    assert.equal(result.artifacts[0]?.generationMode, "single-topic");
    assert.equal(result.artifacts[0]?.topic.id, topic.id);
    const artifact = result.artifacts[0];
    assert.ok(artifact);
    if (!artifact)
        return;
    const oracle = evaluateGeneratedProblemOracle(artifact.problem);
    assert.ok(typeof oracle === "number" && Number.isFinite(oracle));
    const response = result.questions[0]?.response;
    assert.equal(response?.kind, "numeric");
    if (response?.kind !== "numeric" || oracle === null)
        return;
    assert.equal(response.expectedValue, oracle);
    const goalVar = artifact.problem.goalVar ?? artifact.problem.targets?.[0] ?? artifact.problem.solution.at(-1)?.targetVar;
    assert.ok(goalVar);
    if (!goalVar)
        return;
    const corrupted = {
        ...artifact.problem,
        system: { ...artifact.problem.system, [goalVar]: oracle + 1000 }
    };
    assert.equal(evaluateGeneratedProblemOracle(corrupted), oracle);
});
test("assessment runtime enforces multi-step paths for structured problem generation", async () => {
    const topic = await loadTopic("powerplant_design_open_feedwater_heater");
    assert.ok(topic);
    if (!topic)
        return;
    const runtime = createAssessmentRuntime({
        topics: [topic],
        options: { mode: "SI", crossSubjectChance: 0 }
    });
    const result = generateAssessmentBatch(runtime, engineRequest({
        count: 1,
        kinds: ["structured-multi-step"],
        seed: "runtime-structured-seed-01"
    }));
    assert.equal(result.status, "complete", JSON.stringify(result.diagnostics));
    const question = result.questions[0];
    assert.ok(question);
    if (!question)
        return;
    assert.equal(question.kind, "structured-multi-step");
    assert.equal(question.response.kind, "structured");
    assert.ok(question.solution.steps.length >= 2);
    assert.equal(question.solution.independentlyValidated, true);
    assertAssessmentInvariants(question);
});
test("structured assessments deterministically grade evidence-backed selections and partial credit", () => {
    const question = { response: { kind: "structured", fields: [
                { id: "equation", label: "Governing equation", response: { kind: "selection", purpose: "governing-equation",
                        options: [
                            { id: "axial", label: "Average axial stress", evidenceId: "relation:axial", provenance },
                            { id: "torsion", label: "Torsional stress", evidenceId: "relation:torsion", provenance }
                        ], correctOptionId: "axial" } },
                { id: "assumption", label: "Assumption", response: { kind: "selection", purpose: "assumption",
                        options: [
                            { id: "uniform", label: "Uniform average stress", evidenceId: "assumption:uniform", provenance },
                            { id: "plastic", label: "Fully plastic response", evidenceId: "assumption:plastic", provenance }
                        ], correctOptionId: "uniform" } }
            ] } };
    const correct = evaluateAssessmentResponse(question, { kind: "structured", fields: {
            equation: { kind: "selection", optionId: "axial" }, assumption: { kind: "selection", optionId: "uniform" }
        } });
    assert.equal(correct.status, "correct");
    assert.equal(correct.score, 1);
    const partial = evaluateAssessmentResponse(question, { kind: "structured", fields: {
            equation: { kind: "selection", optionId: "axial" }, assumption: { kind: "selection", optionId: "plastic" }
        } });
    assert.equal(partial.status, "partial");
    assert.equal(partial.score, 0.5);
    assert.deepEqual(partial.fieldResults.map(x => x.status), ["correct", "incorrect"]);
    const missing = evaluateAssessmentResponse(question, { kind: "structured", fields: {
            equation: { kind: "selection", optionId: "axial" }
        } });
    assert.equal(missing.status, "invalid");
    assert.equal(missing.fieldResults[1].status, "invalid");
    const mismatch = evaluateAssessmentResponse(question, { kind: "structured", fields: {
            equation: { kind: "numeric", value: 1 }, assumption: { kind: "selection", optionId: "uniform" }
        } });
    assert.equal(mismatch.status, "invalid");
    const unknown = evaluateAssessmentResponse(question, { kind: "structured", fields: {
            equation: { kind: "selection", optionId: "unknown" }, assumption: { kind: "selection", optionId: "uniform" }
        } });
    assert.equal(unknown.status, "invalid");
    const unsupported = evaluateAssessmentResponse({ response: { kind: "structured", fields: [{
                    id: "bad", label: "Bad", response: { kind: "selection", purpose: "constraint",
                        options: [{ id: "a", label: "A", evidenceId: "c:a", provenance: [] }], correctOptionId: "a" }
                }] } }, { kind: "structured", fields: { bad: { kind: "selection", optionId: "a" } } });
    assert.equal(unsupported.status, "unsupported");
});
test("structured problem generation derives equation-selection options from anchored relations", () => {
    const question = {
        kind: "word-problem", response: { kind: "numeric", targetQuantityId: "final" },
        solution: { steps: [
                { id: "first", relationId: "r1", targetQuantityId: "intermediate" },
                { id: "last", relationId: "r2", targetQuantityId: "final" }
            ] },
        knowledge: { relationIds: ["r1", "r2", "r3"], provenance },
        prompt: { stem: "Find the final value.", context: [], instructions: [], targetQuantityIds: ["final"] }
    };
    const problem = {
        solution: [{}, {}],
        equations: [
            { id: "r1", name: "Governing relation", baseFormula: "x = a + b" },
            { id: "r2", name: "Final relation", baseFormula: "y = x * c" },
            { id: "r3", name: "Alternative relation", baseFormula: "x = a - b" }
        ],
        solverRelations: [],
        varsDb: { intermediate: { name: "Intermediate", unit: "m" }, final: { name: "Final", unit: "m" } },
        system: { _u: {} }
    };
    const structured = createStructuredMultiStepAssessment(question, problem, { intermediate: 2, final: 6 });
    assert.ok(structured);
    const field = structured.response.fields.find(item => item.response.kind === "selection");
    assert.equal(field.id, "decision:governing-equation");
    assert.equal(field.response.correctOptionId, "r1");
    assert.equal(field.response.options.length, 3);
    assert.ok(field.response.options.every(option => question.knowledge.relationIds.includes(option.evidenceId)));
});
test("structured assessment replay values are normalized into canonical response units", () => {
    const question = {
        id: "mixed-unit-structured-response",
        kind: "word-problem",
        prompt: { stem: "A shaft carries transverse loading." },
        response: { kind: "numeric", targetQuantityId: "I" },
        solution: { steps: [
                { id: "span", relationId: "span", targetQuantityId: "a" },
                { id: "force", relationId: "force", targetQuantityId: "F" },
                { id: "inertia", relationId: "inertia", targetQuantityId: "I" }
            ] },
        knowledge: { relationIds: [], provenance: [] }
    };
    const problem = {
        solution: [{}, {}, {}],
        equations: [],
        solverRelations: [],
        varsDb: {
            a: { name: "Bearing span", unit: "mm", dimension: "Length" },
            F: { name: "Resultant force", unit: "N", dimension: "Force" },
            I: { name: "Second moment of area", unit: "mm^4", dimension: "Second Moment of Area" }
        },
        system: { _u: { a: "ftm", F: "kip", I: "in^4" } }
    };
    const structured = createStructuredMultiStepAssessment(question, problem, {
        a: 0.2,
        F: 0.95564114603757,
        I: 1.2743264679880255
    });
    assert.ok(structured);
    const numericFields = structured.response.fields.filter(field => field.response.kind === "numeric");
    assert.deepEqual(numericFields.map(field => field.response.unit), ["mm", "N", "mm^4"]);
    const expected = [365.76, 4250.9036022366345, 530414.7224504964];
    numericFields.forEach((field, index) => {
        assert.ok(Math.abs(field.response.expectedValue - expected[index]) <= Math.abs(expected[index]) * 1e-10);
    });
    const incompatible = {
        ...problem,
        system: { _u: { ...problem.system._u, a: "kg" } }
    };
    assert.equal(createStructuredMultiStepAssessment(question, incompatible, {
        a: 0.2,
        F: 0.95564114603757,
        I: 1.2743264679880255
    }), null);
});
test("numeric structured grading covers unit conversion and inclusive tolerance boundaries", () => {
    const question = { response: {
            kind: "numeric", targetQuantityId: "length", expectedValue: 2, unit: "m",
            absoluteTolerance: 0.01, relativeTolerance: 0
        } };
    const atBoundary = evaluateAssessmentResponse(question, { kind: "numeric", value: 2.01, unit: "m" });
    assert.equal(atBoundary.status, "correct");
    const converted = evaluateAssessmentResponse(question, { kind: "numeric", value: 200, unit: "cm" });
    assert.equal(converted.status, "correct");
    const outside = evaluateAssessmentResponse(question, { kind: "numeric", value: 2.0101, unit: "m" });
    assert.equal(outside.status, "incorrect");
    const mismatched = evaluateAssessmentResponse(question, { kind: "numeric", value: 2, unit: "kg" });
    assert.equal(mismatched.status, "invalid");
    const missing = evaluateAssessmentResponse(question, { kind: "numeric", value: Number.NaN, unit: "m" });
    assert.equal(missing.status, "invalid");
});
test("authored Algebra Q3 remains a candidate until its answer is independently validated", () => {
    const knowledge = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    const [question] = buildAuthoredAlgebraCandidateQuestions(knowledge);
    assert.ok(question);
    assert.equal(question.origin.validationStatus, "candidate");
    assert.equal(question.solution.independentlyValidated, false);
    assert.equal(question.solution.oracleId, null);
    assert.ok(question.reasoning.evidenceRelationIds.length > 0);
    const projected = toAuthoredMcqSets([question]);
    assert.equal(projected.length, 0, "candidate content must not enter the verified runtime MCQ projection");
});
test("authored Algebra Q81 compiles into the canonical question and MCQ projection", () => {
    const knowledge = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    const questions = buildAuthoredAlgebraQuestions(knowledge);
    assert.equal(questions.length, 13);
    const question = questions[0];
    const validation = validateAuthoredAssessmentQuestion(question);
    assert.equal(validation.valid, true, validation.issues.join("; "));
    const unsupportedPremiseVersion = structuredClone(question);
    unsupportedPremiseVersion.premise.version = 2;
    const rejectedVersion = validateAuthoredAssessmentQuestion(unsupportedPremiseVersion);
    assert.equal(rejectedVersion.valid, false);
    assert.ok(rejectedVersion.issues.includes("Authored premise version must be supported."));
    assert.equal(question.origin.kind, "authored");
    assert.equal(question.origin.sourceId, "pr759-algebra-bank");
    assert.equal(question.origin.sourceQuestionId, "81");
    assert.deepEqual(question.origin.sourcePage, []);
    assert.equal(question.solution.independentlyValidated, true);
    assert.equal(question.solution.oracleId, "pr759-algebra-q81-independent-oracle");
    const correct = question.response.choices.find(choice => choice.role === "correct");
    assert.equal(2 * 4 - 1, 7);
    assert.equal(correct.text, "7");
    assert.deepEqual(question.response.choices.filter(choice => choice.role === "distractor").map(choice => choice.distractor.derivation), ["2 × 4 = 8.", "2 × (4 − 1) = 6.", "2 × 4 + 1 = 9."]);
    const projected = toAuthoredMcqSets(questions);
    assert.equal(projected.length, 8);
    const functionsSet = projected.find(set => set.id === "authored_algebra_functions_domains_composition_inverses");
    const linearSet = projected.find(set => set.id === "authored_algebra_linear_equations_inequalities_and_absolute_value");
    const quadraticSet = projected.find(set => set.id === "authored_algebra_quadratic_equations_and_functions");
    const percentageSet = projected.find(set => set.id === "authored_algebra_ratios_proportions_and_percentages");
    const realNumbersSet = projected.find(set => set.id === "authored_algebra_real_numbers_and_operations");
    const scientificSet = projected.find(set => set.id === "authored_algebra_scientific_notation");
    const radicalSet = projected.find(set => set.id === "authored_algebra_exponents_radicals_and_logarithms");
    const polynomialSet = projected.find(set => set.id === "authored_algebra_polynomial_operations");
    assert.ok(functionsSet);
    assert.ok(linearSet);
    assert.ok(quadraticSet);
    assert.ok(percentageSet);
    assert.ok(realNumbersSet);
    assert.ok(scientificSet);
    assert.ok(radicalSet);
    assert.ok(polynomialSet);
    assert.equal(radicalSet.count, 1);
    assert.equal(polynomialSet.count, 1);
    assert.equal(scientificSet.count, 2);
    assert.equal(functionsSet.isGenerated, false);
    assert.equal(functionsSet.count, 1);
    assert.equal(functionsSet.questions[0].assessment.origin.kind, "authored");
    assert.equal(functionsSet.questions[0].answer, "7");
    assert.equal(linearSet.count, 1);
    assert.equal(linearSet.questions[0].assessment.origin.sourceQuestionId, "57");
    assert.equal(linearSet.questions[0].answer, "5");
    assert.equal(quadraticSet.count, 1);
    assert.equal(quadraticSet.questions[0].assessment.origin.sourceQuestionId, "73");
    assert.equal(quadraticSet.questions[0].assessment.kind, "multi-step-mcq");
    assert.equal(percentageSet.count, 3);
    assert.ok(percentageSet.questions.some(question => question.assessment.origin.sourceQuestionId === "12" && question.answer === "25%"));
    assert.ok(percentageSet.questions.some(question => question.assessment.origin.sourceQuestionId === "10" && question.answer === "₱680"));
    assert.ok(percentageSet.questions.some(question => question.assessment.origin.sourceQuestionId === "9" && question.answer === "20 L"));
    assert.equal(realNumbersSet.count, 3);
    const fractionDivision = realNumbersSet.questions.find(question => question.assessment.origin.sourceQuestionId === "8");
    assert.ok(fractionDivision);
    assert.equal(fractionDivision.answer, "2/3");
});
test("authored Algebra Q12 loads as a currency-aware percentage-change MCQ set", async () => {
    const setId = "authored_algebra_ratios_proportions_and_percentages";
    assert.equal(hasMcqSet(setId), true);
    const manifestEntry = MCQ_MANIFEST.find(entry => entry.id === setId);
    assert.equal(manifestEntry?.count, 3);
    const canonicalKnowledge = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    const canonicalSet = toAuthoredMcqSets(buildAuthoredAlgebraQuestions(canonicalKnowledge))
        .find(set => set.id === setId);
    assert.ok(canonicalSet);
    assert.equal(manifestEntry?.title, canonicalSet.title);
    assert.equal(manifestEntry?.subject, canonicalSet.subject);
    assert.equal(manifestEntry?.category, canonicalSet.category);
    const loaded = await loadMcqSet(setId);
    assert.ok(loaded);
    assert.equal(loaded.count, 3);
    const percentageIncrease = loaded.questions.find(question => question.assessment.origin.sourceQuestionId === "12");
    assert.ok(percentageIncrease);
    assert.equal(percentageIncrease.answer, "25%");
    assert.equal(percentageIncrease.assessment.kind, "multi-step-mcq");
    assert.equal(percentageIncrease.assessment.knowledge.modelId, canonicalSet.questions.find(question => question.assessment.origin.sourceQuestionId === "12").assessment.knowledge.modelId);
});
test("authored Algebra Q9 uses dimensioned mixture proportions", async () => {
    const loaded = await loadMcqSet("authored_algebra_ratios_proportions_and_percentages");
    assert.ok(loaded);
    assert.equal(loaded.count, 3);
    const mixture = loaded.questions.find(question => question.assessment.origin.sourceQuestionId === "9");
    assert.ok(mixture);
    assert.equal(mixture.answer, "20 L");
    assert.equal(mixture.assessment.solution.oracleId, "pr759-algebra-q9-independent-oracle");
    assert.equal(mixture.assessment.knowledge.modelId, mixture.assessment.premise.sourceModelIds[0]);
});
test("authored Algebra Q27 preserves the nonnegative-domain radical identity", async () => {
    const loaded = await loadMcqSet("authored_algebra_exponents_radicals_and_logarithms");
    assert.ok(loaded);
    assert.equal(loaded.count, 1);
    const question = loaded.questions.find(item => item.assessment.origin.sourceQuestionId === "27");
    assert.ok(question);
    assert.equal(question.answer, "12x");
    assert.equal(question.assessment.solution.oracleId, "pr759-algebra-q27-independent-oracle");
    assert.equal(question.assessment.solution.independentlyValidated, true);
    assert.deepEqual(question.assessment.solution.steps.map(step => step.dependsOn), [
        [], ["evaluate-principal-coefficient-root"]
    ]);
    const xFact = question.assessment.premise.facts.find(item => item.id === "variable-domain");
    assert.ok(xFact);
    assert.ok(question.assessment.premise.constraints.some(item => item.kind === "variable-domain" &&
        item.quantityId === xFact.quantityId &&
        item.domain.nonNegative === true));
});
test("authored Algebra Q33 combines polynomial coefficients by like powers", async () => {
    const loaded = await loadMcqSet("authored_algebra_polynomial_operations");
    assert.ok(loaded);
    assert.equal(loaded.count, 1);
    const question = loaded.questions.find(item => item.assessment.origin.sourceQuestionId === "33");
    assert.ok(question);
    assert.equal(question.answer, "4x² − 5x − 1");
    assert.equal(question.assessment.solution.oracleId, "pr759-algebra-q33-independent-oracle");
    assert.equal(question.assessment.solution.independentlyValidated, true);
    assert.equal(question.assessment.solution.steps.length, 3);
    assert.deepEqual([3 + 1, 2 - 7, -5 + 4], [4, -5, -1]);
});
test("authored Algebra Q17 and Q19 load through the scientific-notation knowledge model", async () => {
    const loaded = await loadMcqSet("authored_algebra_scientific_notation");
    assert.ok(loaded);
    assert.equal(loaded.count, 2);
    const q17 = loaded.questions.find(question => question.assessment.origin.sourceQuestionId === "17");
    const q19 = loaded.questions.find(question => question.assessment.origin.sourceQuestionId === "19");
    assert.ok(q17 && q19);
    assert.equal(q17.answer, "5.6 × 10⁻⁴");
    assert.equal(q19.answer, "6 × 10⁷");
    assert.equal(q17.assessment.solution.oracleId, "pr759-algebra-q17-independent-oracle");
    assert.equal(q19.assessment.solution.oracleId, "pr759-algebra-q19-independent-oracle");
    assert.equal(q17.assessment.solution.independentlyValidated, true);
    assert.equal(q19.assessment.solution.independentlyValidated, true);
    assert.equal(q17.assessment.solution.steps.length, 3);
    assert.equal(q19.assessment.solution.steps.length, 4);
    assert.equal(q17.assessment.knowledge.modelId, q19.assessment.knowledge.modelId);
});
test("authored Algebra Q1 and Q2 load with independently checked precedence chains", async () => {
    const loaded = await loadMcqSet("authored_algebra_real_numbers_and_operations");
    assert.ok(loaded);
    const q1 = loaded.questions.find(question => question.assessment.origin.sourceQuestionId === "1");
    const q2 = loaded.questions.find(question => question.assessment.origin.sourceQuestionId === "2");
    assert.ok(q1 && q2);
    assert.equal(q1.answer, "0");
    assert.equal(q2.answer, "31");
    assert.equal(q1.assessment.solution.oracleId, "pr759-algebra-q1-independent-oracle");
    assert.equal(q2.assessment.solution.oracleId, "pr759-algebra-q2-independent-oracle");
    assert.equal(q1.assessment.solution.independentlyValidated, true);
    assert.equal(q2.assessment.solution.independentlyValidated, true);
    assert.deepEqual(q1.assessment.solution.steps.map(step => step.dependsOn), [
        [], ["evaluate-grouped-addition"], ["multiply-grouped-result"]
    ]);
    assert.deepEqual(q2.assessment.solution.steps.map(step => step.dependsOn), [
        [], ["evaluate-power"], ["multiply-power-by-three"]
    ]);
});
test("authored Algebra Q8 loads through the canonical real-number operations set", async () => {
    const setId = "authored_algebra_real_numbers_and_operations";
    assert.equal(hasMcqSet(setId), true);
    const manifestEntry = MCQ_MANIFEST.find(entry => entry.id === setId);
    assert.equal(manifestEntry?.count, 3);
    const loaded = await loadMcqSet(setId);
    assert.ok(loaded);
    assert.equal(loaded.count, 3);
    const fractionDivision = loaded.questions.find(question => question.assessment.origin.sourceQuestionId === "8");
    assert.ok(fractionDivision);
    assert.equal(fractionDivision.answer, "2/3");
    assert.equal(fractionDivision.assessment.solution.oracleId, "pr759-algebra-q8-independent-oracle");
});
test("authored Algebra Q10 uses negative percentage change for a discounted sale price", async () => {
    const loaded = await loadMcqSet("authored_algebra_ratios_proportions_and_percentages");
    assert.ok(loaded);
    assert.equal(loaded.count, 3);
    const discount = loaded.questions.find(question => question.assessment.origin.sourceQuestionId === "10");
    assert.ok(discount);
    assert.equal(discount.answer, "₱680");
    assert.equal(discount.assessment.kind, "multi-step-mcq");
    assert.equal(discount.assessment.solution.oracleId, "pr759-algebra-q10-independent-oracle");
    assert.deepEqual(discount.assessment.solution.steps.map(step => step.dependsOn), [
        [], ["convert-discount-rate"], ["calculate-discount-amount"]
    ]);
});
test("authored Algebra Q57 loads as its own canonical linear-equation MCQ set", async () => {
    const setId = "authored_algebra_linear_equations_inequalities_and_absolute_value";
    assert.equal(hasMcqSet(setId), true);
    const manifestEntry = MCQ_MANIFEST.find(entry => entry.id === setId);
    assert.equal(manifestEntry?.count, 1);
    const canonicalKnowledge = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    const canonicalSet = toAuthoredMcqSets(buildAuthoredAlgebraQuestions(canonicalKnowledge))
        .find(set => set.id === setId);
    assert.ok(canonicalSet);
    assert.equal(manifestEntry?.title, canonicalSet.title);
    assert.equal(manifestEntry?.subject, canonicalSet.subject);
    assert.equal(manifestEntry?.category, canonicalSet.category);
    assert.equal(manifestEntry?.count, canonicalSet.count);
    const loaded = await loadMcqSet(setId);
    assert.ok(loaded);
    assert.equal(loaded.count, 1);
    assert.equal(loaded.questions[0].answer, "5");
    assert.equal(loaded.questions[0].assessment.origin.sourceQuestionId, "57");
    assert.equal(loaded.questions[0].assessment.solution.oracleId, "pr759-algebra-q57-independent-oracle");
});
test("authored Algebra Q73 loads as its own canonical quadratic multi-step MCQ set", async () => {
    const setId = "authored_algebra_quadratic_equations_and_functions";
    assert.equal(hasMcqSet(setId), true);
    const manifestEntry = MCQ_MANIFEST.find(entry => entry.id === setId);
    assert.equal(manifestEntry?.count, 1);
    const canonicalKnowledge = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    const canonicalSet = toAuthoredMcqSets(buildAuthoredAlgebraQuestions(canonicalKnowledge))
        .find(set => set.id === setId);
    assert.ok(canonicalSet);
    assert.equal(manifestEntry?.title, canonicalSet.title);
    assert.equal(manifestEntry?.subject, canonicalSet.subject);
    assert.equal(manifestEntry?.category, canonicalSet.category);
    assert.equal(manifestEntry?.count, canonicalSet.count);
    const loaded = await loadMcqSet(setId);
    assert.ok(loaded);
    assert.equal(loaded.count, 1);
    assert.equal(loaded.questions[0].assessment.kind, "multi-step-mcq");
    assert.equal(loaded.questions[0].answer, "x = 2 or x = 3");
    assert.equal(loaded.questions[0].assessment.origin.sourceQuestionId, "73");
});
test("authored Algebra questions are registered and load through the existing MCQ manifest", async () => {
    const setId = "authored_algebra_functions_domains_composition_inverses";
    assert.equal(hasMcqSet(setId), true);
    const manifestEntry = MCQ_MANIFEST.find(entry => entry.id === setId);
    assert.equal(manifestEntry?.count, 1);
    const canonicalKnowledge = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    const canonicalSets = toAuthoredMcqSets(buildAuthoredAlgebraQuestions(canonicalKnowledge));
    const canonicalSet = canonicalSets.find(set => set.id === setId);
    assert.ok(canonicalSet);
    assert.equal(manifestEntry?.title, canonicalSet.title);
    assert.equal(manifestEntry?.subject, canonicalSet.subject);
    assert.equal(manifestEntry?.category, canonicalSet.category);
    assert.equal(manifestEntry?.count, canonicalSet.count);
    const loaded = await loadMcqSet(setId);
    assert.ok(loaded);
    assert.equal(loaded.count, 1);
    assert.equal(loaded.questions[0].answer, "7");
    assert.equal(loaded.questions[0].assessment.origin.kind, "authored");
    assert.equal(loaded.questions[0].assessment.origin.sourceQuestionId, "81");
});
test("3D vector dot and cross relations generate deterministic, oracle-checked shared MCQs", () => {
    const topics = MESL_STATICS_TOPICS.filter(topic => topic.id === "mesl-statics-vector-dot-product" ||
        topic.id === "mesl-statics-vector-cross-product");
    const knowledge = createEngineeringKnowledgeTheory(topics);
    const modelIds = knowledge.models.map(model => model.id);
    const request = {
        count: 6,
        kinds: ["conceptual-mcq", "numerical-mcq"],
        modelIds,
        seed: "statics-vector-products-regression",
        maxCompositionDepth: 0,
        maxCandidateEvaluations: 10
    };
    const engine = createAssessmentEngine();
    const result = engine.generate(knowledge, request);
    const repeated = engine.generate(knowledge, request);
    assert.equal(result.status, "complete", JSON.stringify({ count: result.questions.length, kinds: result.questions.map(question => question.kind), diagnostics: result.diagnostics }));
    assert.equal(result.questions.length, 6);
    assert.deepEqual(repeated.questions, result.questions);
    assert.deepEqual(new Set(result.questions.map(question => question.knowledge.modelId)).size, 2);
    const methodQuestions = result.questions.filter(question => question.solution.oracleId === "vector3-operation-selection-oracle-v1");
    const numericalQuestions = result.questions.filter(question => question.kind === "numerical-mcq");
    assert.equal(methodQuestions.length, 2);
    assert.equal(numericalQuestions.length, 4);
    assert.ok(methodQuestions.every(question => question.kind === "conceptual-mcq"));
    assert.deepEqual(new Set(methodQuestions.map(question => question.response.correctChoiceId)), new Set(["dot-product", "cross-product"]));
    assert.ok(result.questions.some(question => question.solution.oracleId === "vector3-dot-product-oracle-v1"));
    assert.equal(result.questions.filter(question => question.solution.oracleId === "vector3-cross-product-oracle-v1").length, 3);
    for (const question of result.questions) {
        assertAssessmentInvariants(question);
        assert.equal(question.response.kind, "single-choice");
        assert.ok(question.premise.facts.every(fact => fact.provenance.length >= 2));
        const correct = question.response.choices.find(choice => choice.id === question.response.correctChoiceId);
        assert.ok(correct);
        const evaluation = evaluateAssessmentResponse(question, {
            kind: "single-choice",
            choiceId: question.response.correctChoiceId
        });
        assert.equal(evaluation.status, "correct");
        assert.equal(evaluation.isCorrect, true);
        assert.ok(question.response.choices.filter(choice => choice.role === "distractor").every(choice => choice.distractor?.diagnostic.includes("not a learner diagnosis")));
    }
    const sets = toGeneratedMcqSets(result, knowledge);
    assert.equal(sets.length, 2);
    assert.equal(sets.reduce((total, set) => total + set.questions.length, 0), 6);
});
test("3D vector assessment fails closed when a required component unit is invalid", () => {
    const topics = MESL_STATICS_TOPICS.filter(topic => topic.id === "mesl-statics-vector-dot-product");
    const knowledge = createEngineeringKnowledgeTheory(topics);
    const badQuantity = knowledge.quantities.find(quantity => quantity.modelId === knowledge.models[0]?.id && quantity.localKey === "Fx");
    assert.ok(badQuantity);
    const invalidKnowledge = Object.freeze({
        ...knowledge,
        quantities: Object.freeze(knowledge.quantities.map(quantity => quantity.id === badQuantity.id ? Object.freeze({ ...quantity, unit: "kg" }) : quantity))
    });
    const result = createAssessmentEngine().generate(invalidKnowledge, {
        count: 1,
        kinds: ["numerical-mcq"],
        modelIds: [knowledge.models[0].id],
        seed: "invalid-vector-unit",
        maxCompositionDepth: 0,
        maxCandidateEvaluations: 5
    });
    assert.equal(result.status, "unavailable");
    assert.equal(result.questions.length, 0);
    assert.ok(result.diagnostics.some(diagnostic => diagnostic.code === "CANDIDATE_REJECTED"));
});

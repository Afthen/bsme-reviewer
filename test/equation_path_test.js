import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { assessEquationChoice, buildEquationSelectionExercise, getEquationSelectionCandidates, getEquationSelectionFrontier, validateEquationPath } from "../src/core/knowledge/equation_path.js";
import { generateAutonomousProblem, generateProblem, ProblemGenerationDepthError } from "../src/core/problem/problem_gen.js";
import { SHAFT_RIGIDITY_DEFLECTION_RELATIONS } from "../src/topics/machine_design/shafting/rigidity_deflection/relations.js";
import { SHAFT_RIGIDITY_DEFLECTION_VARS_DB } from "../src/topics/machine_design/shafting/rigidity_deflection/schema.js";
const relations = [
    { id: "eq-x-sum", masteryId: "x-sum", nodes: ["x", "a", "b"], baseFormula: "x = a + b" },
    { id: "eq-y-product", masteryId: "y-product", nodes: ["y", "x", "c"], baseFormula: "y = x * c" },
    { id: "eq-z-sum", masteryId: "z-sum", nodes: ["z", "a", "b"], baseFormula: "z = a + b" },
    { id: "eq-x-alt", masteryId: "x-alt", nodes: ["x", "a", "b"], baseFormula: "x = a - b" }
];
describe("Study equation-selection path validator", () => {
    test("exercise builder exposes givens and terminal goal but withholds numerical solution state", () => {
        const exercise = buildEquationSelectionExercise({
            topicId: "topic-a",
            givens: ["a", "b", "c"],
            goalVar: "y",
            targets: ["y"],
            system: { sys: "SI", x: 999, y: 123 },
            varsDb: {},
            solverRelations: relations,
            solution: [{ targetVar: "y", expectedVal: 123 }],
            allSteps: [{ targetVar: "x", expectedVal: 456 }]
        });
        assert.deepEqual(exercise.givens, ["a", "b", "c"]);
        assert.deepEqual(exercise.targets, ["y"]);
        assert.equal(exercise.systemMode, "SI");
        assert.equal("system" in exercise, false);
        assert.equal("solution" in exercise, false);
        assert.equal("allSteps" in exercise, false);
        assert.equal(JSON.stringify(exercise).includes("123"), false);
    });
    test("accepts a complete multi-step dependency path", () => {
        const result = validateEquationPath({
            givens: ["a", "b", "c"],
            targets: ["y"],
            selectedEquationIds: ["eq-x-sum", "eq-y-product"],
            relations
        });
        assert.equal(result.valid, true);
        assert.deepEqual(result.contributingMasteryIds, ["x-sum", "y-product"]);
    });
    test("accepts an alternate valid route rather than requiring a reference chain", () => {
        const result = validateEquationPath({
            givens: ["a", "b", "c"],
            targets: ["y"],
            selectedEquationIds: ["eq-x-alt", "eq-y-product"],
            relations
        });
        assert.equal(result.valid, true);
        assert.deepEqual(result.contributingEquationIds, ["eq-x-alt", "eq-y-product"]);
    });
    test("rejects a relation selected before its dependencies are known", () => {
        const result = validateEquationPath({
            givens: ["a", "b", "c"],
            targets: ["y"],
            selectedEquationIds: ["eq-y-product", "eq-x-sum"],
            relations
        });
        assert.equal(result.reason, "not_yet_applicable");
    });
    test("rejects duplicate, unknown, redundant, and irrelevant relations", () => {
        const base = { givens: ["a", "b", "c"], targets: ["y"], relations };
        assert.equal(validateEquationPath({ ...base, selectedEquationIds: ["eq-x-sum", "eq-x-sum"] }).reason, "duplicate_equation");
        assert.equal(validateEquationPath({ ...base, selectedEquationIds: ["missing"] }).reason, "unknown_equation");
        assert.equal(validateEquationPath({ ...base, selectedEquationIds: ["eq-x-sum", "eq-x-alt"] }).reason, "redundant_equation");
        assert.equal(validateEquationPath({ ...base, selectedEquationIds: ["eq-x-sum", "eq-y-product", "eq-z-sum"] }).reason, "irrelevant_equation");
    });
    test("reports an unreachable target as incomplete", () => {
        const result = validateEquationPath({
            givens: ["a", "b"],
            targets: ["y"],
            selectedEquationIds: ["eq-x-sum"],
            relations
        });
        assert.equal(result.status, "incomplete");
        assert.deepEqual(result.missingTargets, ["y"]);
    });
    test("supports multiple targets and resolves the active system variant", () => {
        const multi = validateEquationPath({
            givens: ["a", "b", "c"],
            targets: ["x", "y"],
            selectedEquationIds: ["eq-x-sum", "eq-y-product"],
            relations
        });
        assert.equal(multi.valid, true);
        const variant = validateEquationPath({
            givens: ["c"],
            targets: ["x"],
            selectedEquationIds: ["eq-variant"],
            systemMode: "US",
            varsDb: {},
            relations: [{
                    id: "eq-variant",
                    nodes: ["x", "a"],
                    baseFormula: "x = a + 1",
                    variants: { US: { nodes: ["x", "c"], baseFormula: "x = 2 * c" } }
                }]
        });
        assert.equal(variant.valid, true);
    });
    test("rejects relations that cannot isolate the newly derived variable", () => {
        const result = validateEquationPath({
            givens: ["k"],
            targets: ["r_c"],
            selectedEquationIds: ["eq-self"],
            relations: [{ id: "eq-self", nodes: ["r_c", "k"], baseFormula: "e_th = 1 - (1 / (r_k^(k - 1))) * ((r_c^k - 1) / (k * (r_c - 1)))" }]
        });
        assert.equal(result.reason, "not_isolatable");
    });
    test("candidate pool contains only relations with an isolatable variable", () => {
        const candidates = getEquationSelectionCandidates([
            ...relations,
            { id: "bad", nodes: ["r_c", "k"], baseFormula: "e_th = 1 - (1 / (r_k^(k - 1))) * ((r_c^k - 1) / (k * (r_c - 1)))" },
            { id: "derivation-only", solverCapable: false, nodes: ["x", "a"], baseFormula: "x = a" },
            { id: "not-assessed", mastery: false, nodes: ["x", "a"], baseFormula: "x = a" }
        ], null, {});
        assert.equal(candidates.some(relation => relation.id === "bad"), false);
        assert.equal(candidates.some(relation => relation.id === "derivation-only"), false);
        assert.equal(candidates.some(relation => relation.id === "not-assessed"), false);
    });
});
describe("Study generation profile", () => {
    test("minimum solution depth is a hard constraint in autonomous graph generation", () => {
        const result = generateAutonomousProblem([{ id: "single", nodes: ["x", "a", "b"], baseFormula: "x = a + b" }], { x: 3, a: 1, b: 2 }, {}, () => 0, null, { minimumSteps: 2 });
        assert.equal(result, null);
    });
});
test("generateProblem returns a typed error when no path meets the hard minimum depth", () => {
    const topic = {
        id: "single-step-only",
        title: "Single-step-only fixture",
        varsDb: {},
        equations: [],
        solverRelations: [
            { id: "single", nodes: ["x", "a", "b"], baseFormula: "x = a + b" }
        ],
        createSystem: ({ sys }) => ({ sys, x: 3, a: 1, b: 2 })
    };
    assert.throws(() => generateProblem(topic, () => 0, {
        mode: "SI",
        generationProfile: { minimumSteps: 2, disableFading: true }
    }), error => error instanceof ProblemGenerationDepthError &&
        error.code === "MINIMUM_SOLUTION_DEPTH_UNAVAILABLE" &&
        error.minimumSteps === 2 &&
        error.attempts === 20);
});
test("equation-selection frontier exposes parallel valid choices and excludes applicable dead ends", () => {
    const graph = [
        { id: "goal", nodes: ["y", "x", "z"], baseFormula: "y = x + z" },
        { id: "x-route-a", nodes: ["x", "a", "b"], baseFormula: "x = a + b" },
        { id: "x-route-b", nodes: ["x", "c", "d"], baseFormula: "x = c + d" },
        { id: "dead-end", nodes: ["q", "a", "b"], baseFormula: "q = a + b" }
    ];
    const initial = getEquationSelectionFrontier({
        givens: ["a", "b", "c", "d", "z"],
        targets: ["y"],
        relations: graph
    });
    assert.deepEqual(initial.availableEquationIds, ["x-route-a", "x-route-b"]);
    assert.equal(initial.lockedReasons.goal, "prerequisite_not_determined");
    assert.equal(initial.lockedReasons["dead-end"], "not_on_target_path");
    const next = getEquationSelectionFrontier({
        givens: ["a", "b", "c", "d", "z"],
        targets: ["y"],
        selectedEquationIds: ["x-route-a"],
        relations: graph
    });
    assert.deepEqual(next.availableEquationIds, ["goal"]);
    assert.equal(next.lockedReasons["x-route-b"], "no_new_variable");
});
describe("learner equation-choice assessment", () => {
    const base = { givens: ["a", "b", "c"], targets: ["y"], relations };
    test("accepts an applicable equation/output pair that contributes to the target", () => {
        const result = assessEquationChoice({ ...base, equationId: "eq-x-sum", targetVar: "x" });
        assert.equal(result.valid, true);
        assert.equal(result.targetVar, "x");
        assert.deepEqual(result.inputVariables, ["a", "b"]);
        assert.equal(result.path.status, "incomplete");
    });
    test("diagnoses a downstream choice without hiding or disabling it", () => {
        const result = assessEquationChoice({ ...base, equationId: "eq-y-product", targetVar: "y" });
        assert.equal(result.valid, false);
        assert.equal(result.reason, "prerequisites_not_known");
        assert.equal(Object.hasOwn(result, "unknownVariables"), false);
        assert.equal(Object.hasOwn(result, "actualUnknownVariable"), false);
        assert.equal(Object.hasOwn(result, "knownVariables"), false);
    });
    test("rejects an already-known output without returning the other unknown", () => {
        const result = assessEquationChoice({ ...base, equationId: "eq-x-sum", targetVar: "a" });
        assert.equal(result.valid, false);
        assert.equal(result.reason, "output_already_known");
        assert.equal(result.targetVar, "a");
        assert.equal(Object.hasOwn(result, "actualUnknownVariable"), false);
        assert.equal(Object.hasOwn(result, "unknownVariables"), false);
    });
    test("rejects an applicable equation that cannot advance the requested target", () => {
        const result = assessEquationChoice({ ...base, equationId: "eq-z-sum", targetVar: "z" });
        assert.equal(result.valid, false);
        assert.equal(result.reason, "not_target_relevant");
    });
    test("rejected completed paths do not return internal path or variable details", () => {
        const result = assessEquationChoice({
            givens: ["a", "b", "c"], targets: ["y"],
            selectedEquationIds: ["eq-z-sum", "eq-x-sum"],
            equationId: "eq-y-product", targetVar: "y", relations
        });
        assert.equal(result.valid, false);
        assert.equal(result.reason, "irrelevant_equation");
        assert.equal(Object.hasOwn(result, "path"), false);
        assert.equal(Object.hasOwn(result, "unknownVariables"), false);
        assert.equal(Object.hasOwn(result, "actualUnknownVariable"), false);
    });
    test("accepts a downstream choice only after its prerequisite has been established", () => {
        const result = assessEquationChoice({
            ...base, selectedEquationIds: ["eq-x-sum"],
            equationId: "eq-y-product", targetVar: "y"
        });
        assert.equal(result.valid, true);
        assert.equal(result.path.complete, true);
    });
});
test("shaft modulus target remains reachable without accepting unrelated section-modulus detours", () => {
    const input = {
        givens: ["F_h", "a", "b", "d", "delta_h"],
        targets: ["E"],
        relations: SHAFT_RIGIDITY_DEFLECTION_RELATIONS,
        systemMode: "SI",
        varsDb: SHAFT_RIGIDITY_DEFLECTION_VARS_DB
    };
    const initial = getEquationSelectionFrontier(input);
    assert.equal(initial.validPrefix, true);
    assert.ok(initial.availableEquationIds.includes("eq_base_shaft_solid_i"));
    assert.ok(initial.availableEquationIds.includes("eq_shaft_rdef_span"));
    assert.equal(initial.availableEquationIds.includes("eq_base_shaft_solid_z"), false, JSON.stringify(initial));
    const unrelatedProposal = assessEquationChoice({
        ...input,
        equationId: "eq_base_shaft_solid_z",
        targetVar: "Z"
    });
    assert.equal(unrelatedProposal.valid, false);
    assert.equal(unrelatedProposal.reason, "not_target_relevant");
    const afterInertia = getEquationSelectionFrontier({
        ...input,
        selectedEquationIds: ["eq_base_shaft_solid_i"]
    });
    assert.equal(afterInertia.validPrefix, true);
    assert.ok(afterInertia.availableEquationIds.includes("eq_shaft_rdef_span"));
    assert.equal(afterInertia.availableEquationIds.includes("eq_base_shaft_solid_z"), false);
    const afterInertiaAndSpan = getEquationSelectionFrontier({
        ...input,
        selectedEquationIds: ["eq_base_shaft_solid_i", "eq_shaft_rdef_span"]
    });
    assert.equal(afterInertiaAndSpan.validPrefix, true);
    assert.ok(afterInertiaAndSpan.availableEquationIds.includes("eq_shaft_rdef_dh"));
    const finalChoice = assessEquationChoice({
        ...input,
        selectedEquationIds: ["eq_base_shaft_solid_i", "eq_shaft_rdef_span"],
        equationId: "eq_shaft_rdef_dh",
        targetVar: "E"
    });
    assert.equal(finalChoice.valid, true);
    assert.equal(finalChoice.path.complete, true);
    assert.deepEqual(finalChoice.path.contributingEquationIds, [
        "eq_base_shaft_solid_i",
        "eq_shaft_rdef_span",
        "eq_shaft_rdef_dh"
    ]);
});
test("target frontier retains longer valid derivations alongside shorter alternatives", () => {
    const graph = [
        { id: "goal", nodes: ["y", "x", "z"], baseFormula: "y = x + z" },
        { id: "x-fast", nodes: ["x", "a", "b"], baseFormula: "x = a + b" },
        { id: "q-from-de", nodes: ["q", "d", "e"], baseFormula: "q = d + e" },
        { id: "x-long", nodes: ["x", "q", "f"], baseFormula: "x = q + f" }
    ];
    const givens = ["a", "b", "d", "e", "f", "z"];
    const initial = getEquationSelectionFrontier({ givens, targets: ["y"], relations: graph });
    assert.equal(initial.targetReachable, true);
    assert.ok(initial.availableEquationIds.includes("x-fast"));
    assert.ok(initial.availableEquationIds.includes("q-from-de"));
    assert.equal(initial.availableEquationIds.includes("x-long"), false);
    assert.equal(initial.lockedReasons["x-long"], "prerequisite_not_determined");
    const afterQ = getEquationSelectionFrontier({
        givens,
        targets: ["y"],
        selectedEquationIds: ["q-from-de"],
        relations: graph
    });
    assert.ok(afterQ.availableEquationIds.includes("x-fast"));
    assert.ok(afterQ.availableEquationIds.includes("x-long"));
    const xChoice = assessEquationChoice({
        givens,
        targets: ["y"],
        selectedEquationIds: ["q-from-de"],
        equationId: "x-long",
        targetVar: "x",
        relations: graph
    });
    assert.equal(xChoice.valid, true);
    assert.equal(xChoice.targetVar, "x");
    const yChoice = assessEquationChoice({
        givens,
        targets: ["y"],
        selectedEquationIds: ["q-from-de", "x-long"],
        equationId: "goal",
        targetVar: "y",
        relations: graph
    });
    assert.equal(yChoice.valid, true);
    assert.equal(yChoice.path.complete, true);
    assert.deepEqual(yChoice.path.contributingEquationIds, ["q-from-de", "x-long", "goal"]);
});
test("target frontier rejects circular detours even when their variables become reachable elsewhere", () => {
    const graph = [
        { id: "goal", nodes: ["target", "x", "z"], baseFormula: "target = x + z" },
        { id: "x-base", nodes: ["x", "a", "b"], baseFormula: "x = a + b" },
        { id: "x-cycle", nodes: ["x", "y", "a"], baseFormula: "x = y + a" },
        { id: "y-cycle", nodes: ["y", "x", "b"], baseFormula: "y = x + b" }
    ];
    const frontier = getEquationSelectionFrontier({
        givens: ["a", "b", "z"],
        targets: ["target"],
        relations: graph
    });
    assert.equal(frontier.targetReachable, true);
    assert.deepEqual(frontier.availableEquationIds, ["x-base"]);
    assert.equal(frontier.requiredVariables.includes("y"), false);
    assert.equal(frontier.lockedReasons["x-cycle"], "not_on_target_path");
    assert.equal(frontier.lockedReasons["y-cycle"], "not_on_target_path");
});

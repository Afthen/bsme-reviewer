/**
 * Canonical equation inventory, solver projection, and derivation-graph tests.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { defineEquation, getSolverRelations, validateEquationDerivations, getDerivationGraph } from "../src/core/knowledge/equation.js";
import { defineRelation, systemUnitVariants } from "../src/core/knowledge/relation_builder.js";
import { solveDAG } from "../src/core/knowledge/graph_solver.js";
import { summarizeMasteryMaterial } from "../src/mastery/aggregation.js";
import { torsionTopic } from "../src/topics/machine_design/stress/torsion/index.js";
import { renderEquationDerivation } from "../src/ui/equations/equation_derivation_view.js";
import { generateProblem } from "../src/core/problem/problem_gen.js";
import { springSeriesTopic } from "../src/topics/machine_design/springs/systems/series/index.js";
import { withSeededRandom } from "./matrix_helpers.js";
import { PROBLEM_SESSION_STORAGE_KEY, saveProblemSession, loadProblemSession, restoreProblemSession } from "../src/core/problem/problem_session.js";
class MockElement {
    constructor(tag = "div") {
        this.tagName = tag.toUpperCase();
        this.children = [];
        this.parentNode = null;
        this.className = "";
        this.dataset = {};
        this._textContent = "";
    }
    set textContent(value) {
        this._textContent = String(value ?? "");
        this.children = [];
    }
    get textContent() {
        return this._textContent + this.children.map(child => child.textContent).join("");
    }
    appendChild(child) {
        child.parentNode = this;
        this.children.push(child);
        return child;
    }
}
function withMockDocument(run) {
    const previous = globalThis.document;
    globalThis.document = { createElement: tag => new MockElement(tag) };
    try {
        return run();
    }
    finally {
        if (previous === undefined)
            delete globalThis.document;
        else
            globalThis.document = previous;
    }
}
function findByClass(root, className, found = []) {
    if (root.className === className)
        found.push(root);
    (root.children || []).forEach(child => findByClass(child, className, found));
    return found;
}
test("variadic problem instances retain their exact equation inventory", () => {
    for (const count of [2, 3, 4]) {
        const topic = { ...springSeriesTopic, countRange: [count, count] };
        const problem = withSeededRandom(count * 17, () => generateProblem(topic, () => 0, { mode: "SI" }));
        const expectedInventory = topic.instantiate(count).equations;
        const expectedIds = expectedInventory.map(equation => equation.id);
        assert.deepEqual(problem.equations.map(equation => equation.id), expectedIds, `problem instance with ${count} springs must expose the instantiated equations`);
        assert.ok(problem.solverRelations.every(relation => problem.equations.includes(relation)), "solver relations must be the exact object projection of the active inventory");
        const inventoryIds = new Set(problem.equations.map(equation => equation.id));
        for (const step of problem.allSteps) {
            for (const node of step.derivation?.nodes || step.derivation?.steps || []) {
                assert.ok(inventoryIds.has(node.equationId), `derivation node ${node.id} must resolve in the active ${count}-spring inventory`);
            }
        }
    }
});
test("problem sessions persist the canonical active equation inventory", () => {
    const values = new Map();
    const storage = {
        setItem(key, value) { values.set(key, value); },
        getItem(key) { return values.has(key) ? values.get(key) : null; },
        removeItem(key) { values.delete(key); }
    };
    const equation = defineEquation({
        id: "eq_session_result", name: "Session result", canonicalTex: "y=x"
    });
    const solution = [{ targetVar: "y", expectedVal: 2 }];
    const problem = {
        topicId: "session_topic",
        statement: "A test problem.",
        solution,
        solutionSteps: solution,
        system: { sys: "SI", x: 2, y: 2 },
        equations: [equation],
        solverRelations: []
    };
    assert.equal(saveProblemSession("session_topic", problem, storage), true);
    const loaded = loadProblemSession(storage);
    assert.ok(loaded);
    assert.equal(loaded.problem.solutionSteps, loaded.problem.solution);
    assert.equal(loaded.problem.equations[0].id, equation.id);
    assert.deepEqual(loaded.problem.solverRelations, []);
    assert.deepEqual(restoreProblemSession([{ id: "session_topic" }], ["session_topic"], storage), { topic: { id: "session_topic" }, problem: loaded.problem });
    // Old relation-field sessions are deliberately invalidated by the schema version.
    storage.setItem(PROBLEM_SESSION_STORAGE_KEY, JSON.stringify({
        version: 1,
        topicId: "session_topic",
        problem: {
            topicId: "session_topic",
            statement: "Old session",
            solution: [],
            relations: [],
            system: {}
        }
    }));
    assert.equal(loadProblemSession(storage), null);
});
test("canonical relations may opt out of solver projection", () => {
    const reference = defineRelation({
        id: "eq_synthetic_ill_conditioned_reference",
        name: "Ill-conditioned reference relation",
        formula: "y = x",
        solverCapable: false,
        mastery: false
    });
    assert.equal(reference.baseFormula, "y = x");
    assert.equal(reference.solverCapable, false);
    assert.equal(reference.mastery, false);
    assert.deepEqual(getSolverRelations([reference]), []);
});
test("equations exist independently from solver capability", () => {
    const definition = defineEquation({
        id: "eq_synthetic_integral_definition",
        name: "Synthetic integral definition",
        kind: "definition",
        canonicalTex: "Q = \\int_A q(x)\\,dA"
    });
    const governing = defineEquation({
        id: "eq_synthetic_solver_relation",
        name: "Synthetic governing equation",
        kind: "constitutive",
        canonicalTex: "y = 2x",
        solver: { formula: "y = 2 * x" }
    });
    assert.equal(definition.solverCapable, false);
    assert.equal(definition.mastery, false);
    assert.equal(governing.solverCapable, true);
    assert.equal(governing.mastery, true);
    assert.deepEqual(getSolverRelations([definition, governing]).map(eq => eq.id), [
        "eq_synthetic_solver_relation"
    ]);
    const steps = solveDAG(["x"], { sys: "SI", x: 4, y: 8 }, getSolverRelations([definition, governing]), {});
    assert.equal(steps[0].targetVar, "y");
    assert.equal(steps[0].eqId, "eq_synthetic_solver_relation");
});
test("derivation graphs support branching and convergence over canonical equations", () => {
    const kinematics = defineEquation({
        id: "eq_graph_kinematics", name: "Kinematics", kind: "kinematic",
        canonicalTex: "u = \\frac{x}{t}"
    });
    const constitutive = defineEquation({
        id: "eq_graph_constitutive", name: "Constitutive law", kind: "constitutive",
        canonicalTex: "F = ku"
    });
    const geometry = defineEquation({
        id: "eq_graph_geometry", name: "Geometry", kind: "geometric",
        canonicalTex: "A = \\pi r^2"
    });
    const result = defineEquation({
        id: "eq_graph_result", name: "Combined result", kind: "derived",
        canonicalTex: "F = \\frac{k\\pi r^2}{t}",
        derivation: {
            title: "A derivation with two independent inputs",
            nodes: [
                { id: "kinematics", equationId: "eq_graph_kinematics", label: "Kinematics" },
                { id: "geometry", equationId: "eq_graph_geometry", label: "Geometry" },
                { id: "constitutive", equationId: "eq_graph_constitutive", label: "Constitutive law" },
                { id: "combine", equationId: "eq_graph_result", label: "Combine the relationships" }
            ],
            edges: [
                { from: "kinematics", to: "constitutive", operation: "substitution" },
                { from: "geometry", to: "combine", operation: "geometric substitution" },
                { from: "constitutive", to: "combine", operation: "combine" }
            ]
        }
    });
    const equations = [kinematics, constitutive, geometry, result];
    assert.equal(validateEquationDerivations(equations), true);
    const graph = getDerivationGraph(result.derivation);
    assert.deepEqual(graph.nodes.map(node => node.id), [
        "kinematics", "geometry", "constitutive", "combine"
    ]);
    assert.deepEqual(graph.edges.filter(edge => edge.to === "combine").map(edge => edge.from), [
        "geometry", "constitutive"
    ]);
    const summary = summarizeMasteryMaterial(equations, () => ({
        score: 0.8, hasAttempts: true
    }));
    assert.equal(summary.total, 0);
    assert.equal(summary.observed, 0);
});
test("derivation-only equations are excluded from mastery denominators unless opted in", () => {
    const assessable = defineEquation({
        id: "eq_material_assessed", name: "Assessed", canonicalTex: "a=b", mastery: true
    });
    const explanatory = defineEquation({
        id: "eq_material_explanatory", name: "Explanatory", canonicalTex: "c=d"
    });
    const summary = summarizeMasteryMaterial([assessable, explanatory], equation => equation.id === assessable.id
        ? { score: 0.75, hasAttempts: true }
        : { score: 0, hasAttempts: false });
    assert.equal(summary.total, 1);
    assert.equal(summary.observed, 1);
    assert.equal(summary.score, 0.75);
});
test("system variants carry the active equation derivation into solver steps", () => {
    const common = {
        title: "Common derivation",
        nodes: [{ id: "common", equationId: "eq_variant_identity", label: "Common" }]
    };
    const si = {
        title: "SI derivation",
        nodes: [{ id: "si", equationId: "eq_variant_identity", label: "SI" }]
    };
    const us = {
        title: "US derivation",
        nodes: [{ id: "us", equationId: "eq_variant_identity", label: "US" }]
    };
    const identity = defineEquation({
        id: "eq_variant_identity", name: "Identity", canonicalTex: "y=x"
    });
    const relation = defineRelation({
        id: "eq_variant_solver", name: "Variant relation", formula: "y = x",
        derivation: common,
        variants: {
            SI: { formula: "y = x", derivation: si },
            US: { formula: "y = x", derivation: us }
        }
    });
    const siStep = solveDAG(["x"], { sys: "SI", x: 2, y: 2 }, [relation], {})[0];
    const usStep = solveDAG(["x"], { sys: "US", x: 2, y: 2 }, [relation], {})[0];
    assert.equal(siStep.derivation, si);
    assert.equal(usStep.derivation, us);
    assert.equal(validateEquationDerivations([identity, relation]), true);
});
test("torsion demonstrates the generic equation model without a parallel catalog", () => {
    const equations = torsionTopic.equations;
    assert.ok(Array.isArray(equations));
    assert.equal(torsionTopic.formulaCatalog, undefined);
    assert.equal(validateEquationDerivations(equations), true);
    const solverIds = new Set(getSolverRelations(equations).map(equation => equation.id));
    assert.ok(solverIds.has("eq_stress_tor_solid_j"));
    assert.ok(solverIds.has("eq_stress_tor_solid_stress_j"));
    assert.equal(solverIds.has("eq_torsion_polar_moment_definition"), false);
    assert.equal(solverIds.has("eq_torsion_torque_resultant"), false);
    const stress = equations.find(equation => equation.id === "eq_stress_tor_solid_stress_j");
    assert.ok(stress.derivation);
    assert.ok(stress.derivation.steps.every(step => equations.some(equation => equation.id === step.equationId)));
    assert.ok(equations.some(equation => equation.id === "eq_torsion_polar_moment_definition"));
});
test("equation renderer resolves canonical text and dependency edges from the inventory", () => {
    withMockDocument(() => {
        const source = defineEquation({
            id: "eq_render_source", name: "Source equation", canonicalTex: "a=b"
        });
        const target = defineEquation({
            id: "eq_render_target", name: "Target equation", canonicalTex: "c=d"
        });
        const derivation = {
            title: "Rendered derivation",
            nodes: [
                { id: "source", equationId: source.id },
                { id: "target", equationId: target.id, label: "Target", explanation: "Apply the result." }
            ],
            edges: [{ from: "source", to: "target", operation: "substitution" }]
        };
        const rendered = renderEquationDerivation(derivation, [source, target]);
        assert.ok(rendered.textContent.includes("Rendered derivation"));
        assert.ok(rendered.textContent.includes("substitution"));
        const dependencyLine = findByClass(rendered, "formula-derivation-dependencies")[0];
        assert.ok(dependencyLine);
        assert.ok(dependencyLine.textContent.includes("Source equation (substitution)"));
        assert.equal(dependencyLine.textContent.includes(source.id), false);
        assert.equal(findByClass(rendered, "formula-derivation-equation").length, 2);
        assert.throws(() => renderEquationDerivation({
            nodes: [{ id: "missing", equationId: "eq_not_registered" }]
        }, [source]), /references missing equation/);
    });
});
test("equation identity validation rejects duplicates, missing references, and cycles", () => {
    const equation = defineEquation({
        id: "eq_invalid_root", name: "Root", canonicalTex: "x=y"
    });
    assert.throws(() => validateEquationDerivations([equation, { ...equation }]), /Duplicate equation id/);
    const missing = defineEquation({
        id: "eq_invalid_missing", name: "Missing reference", canonicalTex: "a=b",
        derivation: { nodes: [{ id: "bad", equationId: "eq_absent" }] }
    });
    assert.throws(() => validateEquationDerivations([missing]), /references missing equation/);
    const a = defineEquation({
        id: "eq_cycle_a", name: "A", canonicalTex: "a=b",
        derivation: {
            nodes: [
                { id: "one", equationId: "eq_cycle_a" },
                { id: "two", equationId: "eq_cycle_b" }
            ],
            edges: [{ from: "one", to: "two" }, { from: "two", to: "one" }]
        }
    });
    const b = defineEquation({ id: "eq_cycle_b", name: "B", canonicalTex: "b=c" });
    assert.throws(() => validateEquationDerivations([a, b]), /contains a cycle/);
});
test("shared system unit variants preserve SI and US formula contracts", () => {
    const siUnits = { P: "kPa", r: "dimless", T: "K" };
    const usUnits = { P: "psi", r: "dimless", T: "°R" };
    const relation = defineRelation({
        id: "eq_shared_system_unit_variant",
        name: "Shared system unit variant",
        formula: "T = P * r",
        ...systemUnitVariants("T = P * r", siUnits, usUnits, "T = 2 * P * r", "T=2Pr")
    });
    assert.deepEqual(relation.requiredUnits, siUnits);
    assert.deepEqual(relation.variants.SI.requiredUnits, siUnits);
    assert.equal(relation.variants.SI.baseFormula, "T = P * r");
    assert.deepEqual(relation.variants.US.requiredUnits, usUnits);
    assert.equal(relation.variants.US.baseFormula, "T = 2 * P * r");
    assert.equal(relation.variants.US.canonicalTex, "T=2Pr");
});

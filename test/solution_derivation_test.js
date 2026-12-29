import test from "node:test";
import assert from "node:assert/strict";
import { defineRelation, systemUnitVariants } from "../src/core/knowledge/relation_builder.js";
import { buildSolutionDerivationLayers } from "../src/core/knowledge/solution_derivation.js";
import { buildAlignedDerivationWithAnalysis } from "../src/core/knowledge/derivation.js";
import { projectLearnerKnowledge } from "../src/core/study/learner_knowledge.js";
import { fmtSigFig, displayFloorOk } from "../src/core/physics/dimensions.js";
import { idealBraytonTopic } from "../src/topics/powerplant_design/gas_turbine_power_plants/brayton_ideal/index.js";
import { boilerTopic } from "../src/topics/powerplant_design/steam_power_plants/boiler/index.js";
const dimensionless = {
    a: { name: "A", symbol: "a", unit: "dimless", dimension: "Dimensionless" },
    b: { name: "B", symbol: "b", unit: "dimless", dimension: "Dimensionless" },
    x: { name: "X", symbol: "x", unit: "dimless", dimension: "Dimensionless" },
    y: { name: "Y", symbol: "y", unit: "dimless", dimension: "Dimensionless" },
    z: { name: "Z", symbol: "z", unit: "dimless", dimension: "Dimensionless" }
};
test("derivation graph edges compose a governing principle into an application", () => {
    const heatIn = defineRelation({
        id: "eq_test_heat_in", name: "Heat Input",
        formula: "q_in = c_p * (T_3 - T_2)",
        canonicalTex: "q_{in}=c_p(T_3-T_2)"
    });
    const heatOut = defineRelation({
        id: "eq_test_heat_out", name: "Heat Rejected",
        formula: "q_out = c_p * (T_4 - T_1)",
        canonicalTex: "q_{out}=c_p(T_4-T_1)"
    });
    const balance = defineRelation({
        id: "eq_test_cycle_balance", name: "Cycle Heat Balance",
        formula: "q_net = q_in - q_out",
        canonicalTex: "q_{net}=q_{in}-q_{out}",
        derivation: {
            title: "Cycle heat balance",
            nodes: [
                { id: "input", equationId: heatIn.id },
                { id: "rejection", equationId: heatOut.id },
                { id: "balance", equationId: "eq_test_cycle_balance" }
            ],
            edges: [
                { from: "input", to: "balance", operation: "substitute heat input" },
                { from: "rejection", to: "balance", operation: "subtract heat rejection" }
            ]
        }
    });
    const step = { ...balance, targetVar: "q_net", eqId: balance.id, expectedVal: 10 };
    const layers = buildSolutionDerivationLayers({
        step, equations: [heatIn, heatOut, balance], system: { sys: "SI" }, varsDb: {}
    });
    assert.ok(layers);
    assert.equal(layers.principleTex, "q_{net}=q_{in}-q_{out}");
    assert.match(layers.applicationFormula, /c_p/);
    assert.match(layers.applicationFormula, /T_3/);
    assert.match(layers.applicationFormula, /T_4/);
    assert.doesNotMatch(layers.applicationFormula, /q_in|q_out/);
    assert.equal(layers.instanceStep.baseFormula, layers.applicationFormula);
    assert.equal(layers.instanceStep.targetVar, "q_net");
});
test("composition resolves multi-step dependencies in topological order", () => {
    const source = defineRelation({
        id: "eq_test_source", name: "Source",
        formula: "x = a + 1", canonicalTex: "x=a+1"
    });
    const middle = defineRelation({
        id: "eq_test_middle", name: "Middle",
        formula: "b = x * 2", canonicalTex: "b=2x"
    });
    const target = defineRelation({
        id: "eq_test_target", name: "Target",
        formula: "z = b + y", canonicalTex: "z=b+y",
        derivation: {
            nodes: [
                { id: "source", equationId: source.id },
                { id: "middle", equationId: middle.id },
                { id: "target", equationId: "eq_test_target" }
            ],
            edges: [
                { from: "source", to: "middle", operation: "substitution" },
                { from: "middle", to: "target", operation: "substitution" }
            ]
        }
    });
    const layers = buildSolutionDerivationLayers({
        step: { ...target, targetVar: "z", eqId: target.id },
        equations: [source, middle, target], system: { sys: "SI" }, varsDb: dimensionless
    });
    assert.ok(layers);
    assert.match(layers.applicationFormula, /a/);
    assert.match(layers.applicationFormula, /y/);
    assert.doesNotMatch(layers.applicationFormula, /\bb\b|\bx\b/);
});
test("composition respects the active SI/US formula variant", () => {
    const source = defineRelation({
        id: "eq_test_variant_source", name: "Variant source",
        formula: "q_in = c_p * (T_3 - T_2)",
        canonicalTex: "q_{in}=c_p(T_3-T_2)",
        ...systemUnitVariants("q_in = c_p * (T_3 - T_2)", { c_p: "kJ/(kg*ΔK)", T_3: "K", T_2: "K", q_in: "kJ/kg" }, { c_p: "Btu/(lb_m*Δ°R)", T_3: "°R", T_2: "°R", q_in: "Btu/lb_m" }, "q_in = 2 * c_p * (T_3 - T_2)", "q_{in}=2c_p(T_3-T_2)")
    });
    const target = defineRelation({
        id: "eq_test_variant_target", name: "Variant target",
        formula: "q_total = q_in + q_other",
        canonicalTex: "q_{total}=q_{in}+q_{other}",
        derivation: {
            nodes: [
                { id: "source", equationId: source.id },
                { id: "target", equationId: "eq_test_variant_target" }
            ],
            edges: [{ from: "source", to: "target", operation: "substitution" }]
        }
    });
    const layers = buildSolutionDerivationLayers({
        step: { ...target, targetVar: "q_total", eqId: target.id },
        equations: [source, target], system: { sys: "US" }, varsDb: {}
    });
    assert.ok(layers);
    assert.match(layers.applicationFormula, /2/);
    assert.match(layers.applicationFormula, /q_other/);
});
test("unsupported algebraic graph edges fail closed", () => {
    const source = defineRelation({
        id: "eq_test_unmatched_source", name: "Source",
        formula: "x = a + 1", canonicalTex: "x=a+1"
    });
    const target = defineRelation({
        id: "eq_test_unmatched_target", name: "Target",
        formula: "z = b + 2", canonicalTex: "z=b+2",
        derivation: {
            nodes: [
                { id: "source", equationId: source.id },
                { id: "target", equationId: "eq_test_unmatched_target" }
            ],
            edges: [{ from: "source", to: "target", operation: "algebraic transformation" }]
        }
    });
    assert.equal(buildSolutionDerivationLayers({
        step: { ...target, targetVar: "z", eqId: target.id },
        equations: [source, target], system: { sys: "SI" }, varsDb: {}
    }), null);
});
test("numeric instance substitutes only projected learner knowledge", () => {
    const sourceX = defineRelation({
        id: "eq_test_x", name: "X source",
        formula: "a = x + 1", canonicalTex: "a=x+1"
    });
    const sourceY = defineRelation({
        id: "eq_test_y", name: "Y source",
        formula: "b = y + 2", canonicalTex: "b=y+2"
    });
    const target = defineRelation({
        id: "eq_test_z", name: "Z target",
        formula: "z = a * b", canonicalTex: "z=ab",
        derivation: {
            nodes: [
                { id: "x", equationId: sourceX.id },
                { id: "y", equationId: sourceY.id },
                { id: "z", equationId: "eq_test_z" }
            ],
            edges: [
                { from: "x", to: "z", operation: "substitute a" },
                { from: "y", to: "z", operation: "substitute b" }
            ]
        }
    });
    const layers = buildSolutionDerivationLayers({
        step: { ...target, targetVar: "z", eqId: target.id, expectedVal: 42 },
        equations: [sourceX, sourceY, target], system: { sys: "SI" }, varsDb: dimensionless
    });
    assert.ok(layers);
    const learnerSystem = projectLearnerKnowledge({
        system: {
            x: 3, y: 9876, a: 4, b: 9878, z: 39512,
            _u: { x: "dimless", y: "dimless", a: "dimless", b: "dimless", z: "dimless" }
        },
        varsDb: dimensionless,
        knownVariables: ["x"]
    });
    const instance = buildAlignedDerivationWithAnalysis(layers.instanceStep, learnerSystem, [], dimensionless, [], new Set(), ["x"], {});
    assert.match(instance.tex, /3/);
    assert.match(instance.tex, /y/);
    assert.doesNotMatch(instance.tex, /9876|9878|39512/);
    assert.doesNotMatch(instance.tex, /42/);
    assert.equal(instance.tex.includes("\\boxed"), false);
    const answeredSystem = projectLearnerKnowledge({
        system: {
            x: 3, y: 9876, a: 4, b: 9878, z: 42,
            _u: { x: "dimless", y: "dimless", a: "dimless", b: "dimless", z: "dimless" }
        },
        varsDb: dimensionless,
        knownVariables: ["x", "z"]
    });
    const answeredInstance = buildAlignedDerivationWithAnalysis(layers.instanceStep, answeredSystem, [], dimensionless, [], new Set(), ["x", "z"], {});
    assert.match(answeredInstance.tex, /42/);
    assert.equal(answeredInstance.tex.includes("\\boxed"), true);
});
test("steps without direct authored substitutions use the legacy derivation path", () => {
    assert.equal(buildSolutionDerivationLayers({
        step: { targetVar: "z", baseFormula: "z = x + y", canonicalTex: "z=x+y" },
        equations: [], varsDb: {}, system: { sys: "SI" }
    }), null);
});
test("the canonical Brayton net-work derivation expands turbine and compressor work", () => {
    const system = idealBraytonTopic.createSystem({ sys: "SI" });
    const target = idealBraytonTopic.equations.find(equation => equation.id === "eq_brayton_ideal_wnet");
    assert.ok(target, "canonical net-work equation must exist");
    const layers = buildSolutionDerivationLayers({
        step: { ...target, targetVar: "w_net", eqId: target.id, expectedVal: system.w_net },
        equations: idealBraytonTopic.equations,
        relations: idealBraytonTopic.equations,
        system,
        varsDb: idealBraytonTopic.varsDb
    });
    assert.ok(layers, "authored Brayton derivation graph should compose");
    assert.equal(layers.principleTex, target.canonicalTex);
    assert.match(layers.applicationFormula, /c_p/);
    assert.match(layers.applicationFormula, /T_3/);
    assert.match(layers.applicationFormula, /T_4/);
    assert.match(layers.applicationFormula, /T_2/);
    assert.match(layers.applicationFormula, /T_1/);
    assert.doesNotMatch(layers.applicationFormula, /w_t|w_c/);
});
test("composition stops at learner-known parent outputs and expands only unknown branches", () => {
    const sourceA = defineRelation({
        id: "eq_test_frontier_a", name: "A source",
        formula: "a = x + 1", canonicalTex: "a=x+1"
    });
    const sourceB = defineRelation({
        id: "eq_test_frontier_b", name: "B source",
        formula: "b = y + 2", canonicalTex: "b=y+2"
    });
    const target = defineRelation({
        id: "eq_test_frontier_target", name: "Frontier target",
        formula: "z = a * b", canonicalTex: "z=ab",
        derivation: {
            nodes: [
                { id: "a", equationId: sourceA.id },
                { id: "b", equationId: sourceB.id },
                { id: "target", equationId: "eq_test_frontier_target" }
            ],
            edges: [
                { from: "a", to: "target", operation: "substitute a" },
                { from: "b", to: "target", operation: "substitute b" }
            ]
        }
    });
    const args = {
        step: { ...target, targetVar: "z", eqId: target.id, expectedVal: 42 },
        equations: [sourceA, sourceB, target],
        system: { sys: "SI", x: 3, y: 5, a: 4, b: 7, z: 28 },
        varsDb: dimensionless
    };
    const noneKnown = buildSolutionDerivationLayers({ ...args, knownVariables: [] });
    assert.ok(noneKnown);
    assert.match(noneKnown.applicationFormula, /x/);
    assert.match(noneKnown.applicationFormula, /y/);
    assert.doesNotMatch(noneKnown.applicationFormula, /\ba\b|\bb\b/);
    const aKnown = buildSolutionDerivationLayers({ ...args, knownVariables: new Set(["a"]) });
    assert.ok(aKnown);
    assert.match(aKnown.applicationFormula, /\ba\b/);
    assert.match(aKnown.applicationFormula, /y/);
    assert.doesNotMatch(aKnown.applicationFormula, /x|\bb\b/);
    const bKnown = buildSolutionDerivationLayers({ ...args, knownVariables: new Set(["b"]) });
    assert.ok(bKnown);
    assert.match(bKnown.applicationFormula, /\bb\b/);
    assert.match(bKnown.applicationFormula, /x/);
    assert.doesNotMatch(bKnown.applicationFormula, /y|\ba\b/);
    const aliasVarsDb = {
        ...dimensionless,
        a: { ...dimensionless.a, aliases: ["A_known"] }
    };
    const aliasKnown = buildSolutionDerivationLayers({
        ...args, varsDb: aliasVarsDb, knownVariables: ["A_known"]
    });
    assert.ok(aliasKnown);
    assert.match(aliasKnown.applicationFormula, /\ba\b/);
    assert.doesNotMatch(aliasKnown.applicationFormula, /x/);
    const allKnown = buildSolutionDerivationLayers({
        ...args, knownVariables: new Set(["a", "b"])
    });
    assert.equal(allKnown, null, "all-known parents should not create duplicate Principle/Application layers");
});
test("known intermediate output stops expansion of its entire prerequisite branch", () => {
    const root = defineRelation({
        id: "eq_test_frontier_root", name: "Root source",
        formula: "a = x + 1", canonicalTex: "a=x+1"
    });
    const parent = defineRelation({
        id: "eq_test_frontier_parent", name: "Parent intermediate",
        formula: "b = 2 * a", canonicalTex: "b=2a"
    });
    const target = defineRelation({
        id: "eq_test_frontier_nested_target", name: "Nested target",
        formula: "z = b + y", canonicalTex: "z=b+y",
        derivation: {
            nodes: [
                { id: "root", equationId: root.id },
                { id: "parent", equationId: parent.id },
                { id: "target", equationId: "eq_test_frontier_nested_target" }
            ],
            edges: [
                { from: "root", to: "parent", operation: "substitute a" },
                { from: "parent", to: "target", operation: "substitute b" }
            ]
        }
    });
    const args = {
        step: { ...target, targetVar: "z", eqId: target.id, expectedVal: 12 },
        equations: [root, parent, target],
        system: { sys: "SI", x: 3, a: 4, b: 8, y: 4, z: 12 },
        varsDb: dimensionless
    };
    const aKnown = buildSolutionDerivationLayers({ ...args, knownVariables: ["a"] });
    assert.ok(aKnown);
    assert.match(aKnown.applicationFormula, /a/);
    assert.match(aKnown.applicationFormula, /y/);
    assert.doesNotMatch(aKnown.applicationFormula, /x|\\bb\\b/);
    const bKnown = buildSolutionDerivationLayers({ ...args, knownVariables: ["b"] });
    assert.equal(bKnown, null, "a known intermediate output must stop its entire prerequisite branch");
    const noneKnown = buildSolutionDerivationLayers({ ...args, knownVariables: [] });
    assert.ok(noneKnown);
    assert.match(noneKnown.applicationFormula, /x/);
    assert.match(noneKnown.applicationFormula, /y/);
    assert.doesNotMatch(noneKnown.applicationFormula, /\\ba\\b|\\bb\\b/);
});
test("Boiler efficiency respects the answered Q_flow/Q_f frontier and learner overrides", () => {
    const system = boilerTopic.createSystem({ sys: "US" });
    const target = boilerTopic.equations.find(equation => equation.id === "eq_boiler_efficiency");
    assert.ok(target, "canonical boiler-efficiency relation must exist");
    const args = {
        step: { ...target, targetVar: "eta_B", eqId: target.id, expectedVal: system.eta_B },
        equations: boilerTopic.equations,
        relations: boilerTopic.equations,
        system: { sys: "US" },
        varsDb: boilerTopic.varsDb
    };
    assert.equal(buildSolutionDerivationLayers({ ...args, knownVariables: ["Q_flow", "Q_f"] }), null, "when both intermediate rates are answered, the base efficiency relation is already the application");
    const flowKnown = buildSolutionDerivationLayers({ ...args, knownVariables: ["Q_flow"] });
    assert.ok(flowKnown);
    assert.match(flowKnown.applicationFormula, /Q_flow/);
    assert.match(flowKnown.applicationFormula, /\bm_f\b|\bHV\b/);
    assert.doesNotMatch(flowKnown.applicationFormula, /m_flow|h_out|h_in/);
    const fuelKnown = buildSolutionDerivationLayers({ ...args, knownVariables: ["Q_f"] });
    assert.ok(fuelKnown);
    assert.match(fuelKnown.applicationFormula, /Q_f/);
    assert.match(fuelKnown.applicationFormula, /m_flow|h_out|h_in/);
    assert.doesNotMatch(fuelKnown.applicationFormula, /\bm_f\b|\bHV\b/);
    const fullyExpanded = buildSolutionDerivationLayers({ ...args, knownVariables: [] });
    assert.ok(fullyExpanded);
    assert.doesNotMatch(fullyExpanded.applicationFormula, /Q_flow|Q_f/);
    // When all parents are known the UI uses the base relation as the fallback
    // Instance, but it must still suppress hidden target ground truth.
    const safeFallbackStep = {
        ...target,
        targetVar: "eta_B",
        eqId: target.id,
        expectedVal: system.eta_B,
        suppressTargetResultUntilKnown: true
    };
    const learnerSystem = projectLearnerKnowledge({
        system,
        varsDb: boilerTopic.varsDb,
        knownVariables: ["Q_flow", "Q_f"]
    });
    const submittedQFlow = system.Q_flow * 1.000123;
    const submittedQF = system.Q_f * 0.999876;
    const overrides = { Q_flow: submittedQFlow, Q_f: submittedQF };
    const instance = buildAlignedDerivationWithAnalysis(safeFallbackStep, learnerSystem, [], boilerTopic.varsDb, boilerTopic.equations, new Set(["Q_flow", "Q_f"]), [], overrides);
    const formatKnown = (key, value) => {
        const meta = boilerTopic.varsDb[key] || {};
        const sciVars = new Set(system._sciVars || []);
        const scientific = sciVars.has(key) || !displayFloorOk(value, meta) || Math.abs(value) > 9.99e6;
        return fmtSigFig(value, 6, true, { scientific });
    };
    assert.ok(instance.tex.includes(formatKnown("Q_flow", submittedQFlow)));
    assert.ok(instance.tex.includes(formatKnown("Q_f", submittedQF)));
    assert.doesNotMatch(instance.tex, /\bm_flow\b|\bh_out\b|\bh_in\b|\bm_f\b|\bHV\b/);
    assert.equal(instance.tex.includes("\\boxed{"), false, "hidden boiler-efficiency target must remain suppressed");
    // If the target is learner-known (e.g. explicit reveal/given), prefer the
    // learner-projected value over the hidden expectedVal still attached to step.
    const knownTargetValue = system.eta_B * 1.000123;
    const knownTargetSystem = { ...learnerSystem, eta_B: knownTargetValue };
    const knownTargetStep = { ...safeFallbackStep, expectedVal: system.eta_B };
    const knownTargetResult = buildAlignedDerivationWithAnalysis(knownTargetStep, knownTargetSystem, [], boilerTopic.varsDb, boilerTopic.equations, new Set(["Q_flow", "Q_f", "eta_B"]), [], {});
    const expectedLearnerResult = buildAlignedDerivationWithAnalysis({ ...safeFallbackStep, expectedVal: knownTargetValue }, knownTargetSystem, [], boilerTopic.varsDb, boilerTopic.equations, new Set(["Q_flow", "Q_f", "eta_B"]), [], {});
    const boxedValue = result => result.tex.match(/\\boxed\{([^}]*)\}/)?.[1];
    assert.equal(boxedValue(knownTargetResult), boxedValue(expectedLearnerResult), "known target must use the learner-projected value before hidden expectedVal");
});

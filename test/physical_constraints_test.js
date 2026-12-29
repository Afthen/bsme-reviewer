import test from "node:test";
import assert from "node:assert/strict";
import { inspectPhysicalDomain, validatePhysicalState, validateRelationConstraints, validateTopicConstraints, PhysicalDomainError } from "../src/core/physics/physical_constraints.js";
import { SHAFT_RIGIDITY_DEFLECTION_VARS_DB } from "../src/topics/machine_design/shafting/rigidity_deflection/schema.js";
import { SHAFT_RIGIDITY_DEFLECTION_RELATIONS } from "../src/topics/machine_design/shafting/rigidity_deflection/relations.js";
import { solveDAG } from "../src/core/knowledge/graph_solver.js";
import { shaftRigidityDeflectionTopic } from "../src/topics/machine_design/shafting/rigidity_deflection/index.js";
import { generateProblem, snapProblemGivens } from "../src/core/problem/problem_gen.js";
import { convertUnitValue, evaluatePhysicalAST } from "../src/cas/units/index.js";
import { parseMathAST } from "../src/cas/ast.js";
import { withSeededRandom } from "./matrix_helpers.js";
import { thickWalledCylindersTopic } from "../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/index.js";
import { shaftOverhungDesignTopic } from "../src/topics/machine_design/shafting/overhung_design/index.js";
import { AIR_PROPERTIES_VARS_DB } from "../src/topics/hvac/air_properties/schema.js";
import { AIR_PROPERTIES_RELATIONS } from "../src/topics/hvac/air_properties/relations.js";
import { getConstantValue } from "../src/core/physics/constants_registry.js";
const spanRelation = SHAFT_RIGIDITY_DEFLECTION_RELATIONS.find(relation => relation.id === "eq_shaft_rdef_span");
test("bearing-span variables declare strictly positive physical domains", () => {
    for (const key of ["L", "a", "b"]) {
        assert.deepEqual(SHAFT_RIGIDITY_DEFLECTION_VARS_DB[key].domain, {
            min: 0,
            minInclusive: false
        });
    }
});
test("domain bounds are checked in canonical units when givens use sampled units", () => {
    const state = {
        L: 600,
        a: 360,
        b: 24,
        _u: { L: "mm", a: "mm", b: "cm" }
    };
    assert.equal(validatePhysicalState(state, SHAFT_RIGIDITY_DEFLECTION_VARS_DB, ["L", "a", "b"]), true);
    const invalid = { ...state, a: -1797.47 };
    assert.throws(() => validatePhysicalState(invalid, SHAFT_RIGIDITY_DEFLECTION_VARS_DB, ["L", "a", "b"]), error => error instanceof PhysicalDomainError &&
        error.details.variable === "a" &&
        error.details.reason === "below-minimum");
});
test("the reported L=600 mm, b=239.747 cm configuration is rejected", () => {
    const invalidState = {
        L: 600,
        a: -1797.47,
        b: 239.747,
        _u: { L: "mm", a: "mm", b: "cm" }
    };
    assert.throws(() => validatePhysicalState(invalidState, SHAFT_RIGIDITY_DEFLECTION_VARS_DB, ["L", "a", "b"]), /Physical state violation for a/);
    assert.throws(() => validateRelationConstraints(invalidState, spanRelation, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), /violates the physical domain of a/);
});
test("bearing-span constraints survive relation compilation and enter solver steps", () => {
    assert.equal(spanRelation.constraints.length, 6);
    const state = {
        L: 600,
        a: -1797.47,
        b: 2397.47,
        _u: { L: "mm", a: "mm", b: "mm" }
    };
    const steps = solveDAG(["L", "b"], state, SHAFT_RIGIDITY_DEFLECTION_RELATIONS, SHAFT_RIGIDITY_DEFLECTION_VARS_DB);
    const step = steps.find(item => item.targetVar === "a");
    assert.ok(step, "span partition must solve for a");
    assert.equal(step.constraints.length, 6);
    assert.throws(() => validateRelationConstraints(state, step, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), PhysicalDomainError);
});
test("problem generation rejects impossible bearing geometry before exposing a negative span", () => {
    const validSource = shaftRigidityDeflectionTopic.createSystem({ sys: "SI" });
    const invalidTopic = {
        ...shaftRigidityDeflectionTopic,
        createSystem: () => ({
            ...validSource,
            L: 600,
            a: 100,
            b: 239.747,
            _u: { ...validSource._u, L: "mm", a: "mm", b: "cm" }
        })
    };
    assert.throws(() => generateProblem(invalidTopic, () => 0, { mode: "SI" }), error => error instanceof PhysicalDomainError &&
        error.details.left === "b" &&
        error.details.operator === "<" &&
        error.details.rightVariable === "L");
});
test("domain inspection rejects non-finite values and respects inclusive bounds", () => {
    const meta = { unit: "mm", domain: { min: 0, minInclusive: true } };
    assert.equal(inspectPhysicalDomain(0, meta, "mm"), null);
    assert.equal(inspectPhysicalDomain(-0.001, meta, "mm").reason, "below-minimum");
    assert.equal(inspectPhysicalDomain(Infinity, meta, "mm").reason, "not-finite");
});
test("shared mechanics schemas enforce positive material properties and section geometry", async () => {
    const { STRESS_BASE_VARS } = await import("../src/topics/machine_design/common/stress_base_schema.js");
    for (const key of ["A", "E", "G", "I", "J", "c", "Z", "S_y", "S_ut", "S_e", "sigma_allow", "n_s"]) {
        assert.ok(STRESS_BASE_VARS[key].domain, `${key} must declare its physical domain`);
        assert.equal(STRESS_BASE_VARS[key].domain.minInclusive, false);
    }
    assert.equal(inspectPhysicalDomain(-1, STRESS_BASE_VARS.E, "GPa").reason, "below-minimum");
    assert.equal(inspectPhysicalDomain(0.3, STRESS_BASE_VARS.nu, "dimless"), null);
    assert.equal(inspectPhysicalDomain(0.5, STRESS_BASE_VARS.nu, "dimless").reason, "above-maximum");
});
test("shared gear and vessel schemas reject nonphysical dimensions and tooth counts", async () => {
    const { BASE_GEAR_VARS } = await import("../src/topics/machine_design/common/gear_base_schema.js");
    const { PRESSURE_VESSEL_BASE_VARS } = await import("../src/topics/machine_design/common/pressure_vessel_base_schema.js");
    assert.equal(inspectPhysicalDomain(24, BASE_GEAR_VARS.T_1, "teeth"), null);
    assert.equal(inspectPhysicalDomain(24.5, BASE_GEAR_VARS.T_1, "teeth").reason, "must-be-integer");
    assert.equal(inspectPhysicalDomain(0, PRESSURE_VESSEL_BASE_VARS.t, "mm").reason, "below-minimum");
    assert.equal(inspectPhysicalDomain(0, PRESSURE_VESSEL_BASE_VARS.c_a, "mm"), null);
});
test("psychrometric domains reject impossible absolute temperatures and negative humidity ratios", async () => {
    const { HVAC_BASE_VARS } = await import("../src/topics/hvac/common/hvac_base_schema.js");
    assert.equal(inspectPhysicalDomain(-273, HVAC_BASE_VARS.t_db, "°C"), null);
    assert.equal(inspectPhysicalDomain(-273.16, HVAC_BASE_VARS.t_db, "°C").reason, "below-minimum");
    assert.equal(inspectPhysicalDomain(-0.001, HVAC_BASE_VARS.W, "dimless").reason, "below-minimum");
    assert.equal(inspectPhysicalDomain(0, HVAC_BASE_VARS.W, "dimless"), null);
    assert.equal(inspectPhysicalDomain(0, HVAC_BASE_VARS.P_v, "kPa"), null);
});
test("equation-level cross-variable inequalities compare mixed units canonically", () => {
    const valid = {
        L: 600,
        a: 360,
        b: 24,
        _u: { L: "mm", a: "mm", b: "cm" }
    };
    assert.equal(validateRelationConstraints(valid, spanRelation, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), true);
    const invalid = {
        L: 600,
        a: 100,
        b: 239.747,
        _u: { L: "mm", a: "mm", b: "cm" }
    };
    assert.throws(() => validateRelationConstraints(invalid, spanRelation, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), error => error instanceof PhysicalDomainError &&
        error.details.left === "b" &&
        error.details.operator === "<" &&
        error.details.rightVariable === "L");
});
test("topic-wide bearing constraints reject impossible givens even outside the span equation path", () => {
    const valid = {
        L: 600,
        a: 360,
        b: 24,
        _u: { L: "mm", a: "mm", b: "cm" }
    };
    assert.equal(validateTopicConstraints(valid, shaftRigidityDeflectionTopic, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), true);
    const invalid = {
        L: 600,
        a: 100,
        b: 239.747,
        _u: { L: "mm", a: "mm", b: "cm" }
    };
    assert.throws(() => validateTopicConstraints(invalid, shaftRigidityDeflectionTopic, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), error => error instanceof PhysicalDomainError && error.details.left === "b");
});
test("bearing-span generation preserves physical geometry across adversarial SI, US, and mixed-unit seeds", () => {
    const seeds = [
        ...Array.from({ length: 120 }, (_, index) => index),
        0x7fffffff, 0x80000000, 0xffffffff, 0xdeadbeef,
        0x12345678, 0x9e3779b9, 0xabcdef01, 0x31415926
    ];
    assert.equal(seeds.length, 128);
    let generated = 0;
    for (const mode of ["SI", "US", "MIXED"]) {
        for (const seed of seeds) {
            const mastery = seed % 3 === 0 ? 0 : seed % 3 === 1 ? 0.5 : 0.9;
            const problem = withSeededRandom(seed, () => generateProblem(shaftRigidityDeflectionTopic, () => mastery, { mode }));
            assert.ok(problem, `seed=${seed} mode=${mode} must produce a problem`);
            const state = problem.system;
            const toMillimetres = key => {
                const meta = problem.varsDb[key];
                const unit = state._u?.[key] || meta.unit;
                return convertUnitValue(state[key], unit, "mm", meta.dimension);
            };
            const L = toMillimetres("L");
            const a = toMillimetres("a");
            const b = toMillimetres("b");
            const tolerance = Math.max(1e-8, Math.abs(L) * 1e-10);
            assert.ok(Number.isFinite(L) && L > 0, `seed=${seed} mode=${mode}: L=${L}`);
            assert.ok(Number.isFinite(a) && a > 0, `seed=${seed} mode=${mode}: a=${a}`);
            assert.ok(Number.isFinite(b) && b > 0, `seed=${seed} mode=${mode}: b=${b}`);
            assert.ok(a < L, `seed=${seed} mode=${mode}: a=${a} must be less than L=${L}`);
            assert.ok(b < L, `seed=${seed} mode=${mode}: b=${b} must be less than L=${L}`);
            assert.ok(Math.abs((a + b) - L) <= tolerance, `seed=${seed} mode=${mode}: bearing-span partition failed; a+b=${a + b}, L=${L}`);
            assert.equal(validatePhysicalState(state, problem.varsDb), true, `seed=${seed} mode=${mode}: generated state must satisfy all variable domains`);
            assert.equal(validateTopicConstraints(state, shaftRigidityDeflectionTopic, problem.varsDb), true, `seed=${seed} mode=${mode}: generated state must satisfy topic constraints`);
            for (const key of problem.givens) {
                const meta = problem.varsDb[key];
                if (!meta || !Number.isFinite(state[key]))
                    continue;
                const unit = state._u?.[key] || meta.unit;
                const coherent = convertUnitValue(state[key], unit, meta.unit, meta.dimension);
                assert.ok(Number.isFinite(coherent), `seed=${seed} mode=${mode}: given ${key} must remain finite after unit normalization`);
            }
            generated++;
        }
    }
    assert.equal(generated, 384);
});
test("bearing-span linear equality rejects neat but inconsistent all-positive givens", () => {
    const validMixed = {
        L: 600, a: 35.5, b: 24.5,
        _u: { L: "mm", a: "cm", b: "cm" }
    };
    assert.equal(validateRelationConstraints(validMixed, spanRelation, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), true);
    assert.equal(validateTopicConstraints(validMixed, shaftRigidityDeflectionTopic, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), true);
    const invalidMixed = {
        L: 600, a: 35.5, b: 24,
        _u: { L: "mm", a: "cm", b: "cm" }
    };
    assert.throws(() => validateRelationConstraints(invalidMixed, spanRelation, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), error => error instanceof PhysicalDomainError &&
        error.details.constraintType === "linear" &&
        Math.abs(error.details.residual - 5) < 1e-9);
    assert.throws(() => validateTopicConstraints(invalidMixed, shaftRigidityDeflectionTopic, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), /linear constraint failed/);
});
test("neatification never breaks the bearing-span equality when related givens are snapped", () => {
    const source = {
        L: 600, a: 360, b: 240,
        _u: { L: "mm", a: "mm", b: "mm" }
    };
    for (const givens of [["L", "a", "b"], ["a", "b"], ["L", "b"]]) {
        const snapped = snapProblemGivens(source, givens, SHAFT_RIGIDITY_DEFLECTION_VARS_DB, shaftRigidityDeflectionTopic, SHAFT_RIGIDITY_DEFLECTION_RELATIONS);
        const L = convertUnitValue(snapped.L, snapped._u.L, "mm");
        const a = convertUnitValue(snapped.a, snapped._u.a, "mm");
        const b = convertUnitValue(snapped.b, snapped._u.b, "mm");
        assert.ok(Math.abs(a + b - L) <= 1e-7, `givens=${givens.join(",")}: a+b=${a + b}, L=${L}`);
    }
});
test("multi-variable linear geometry constraints survive seeded pressure-vessel and overhung-shaft generation", () => {
    const seeds = [
        ...Array.from({ length: 56 }, (_, index) => 1000 + index),
        0x7fffffff, 0xffffffff, 0xdeadbeef, 0x12345678,
        0x9e3779b9, 0xabcdef01, 0x31415926, 0xfeedface
    ];
    assert.equal(seeds.length, 64);
    const topics = [
        {
            topic: thickWalledCylindersTopic,
            verify(problem, seed, mode) {
                const mm = key => convertUnitValue(problem.system[key], problem.system._u?.[key] || problem.varsDb[key].unit, "mm", problem.varsDb[key].dimension);
                const ri = mm("r_i"), ro = mm("r_o"), t = mm("t");
                const Di = mm("D_i"), Do = mm("D_o");
                const tolerance = Math.max(1e-8, Math.abs(Do) * 1e-10);
                assert.ok(ri > 0 && ro > ri && t > 0, `seed=${seed} mode=${mode}: invalid cylinder radii/thickness`);
                for (const [name, residual] of [
                    ["t=ro-ri", t - (ro - ri)],
                    ["Di=2ri", Di - 2 * ri],
                    ["Do=2ro", Do - 2 * ro],
                    ["Do=Di+2t", Do - (Di + 2 * t)]
                ])
                    assert.ok(Math.abs(residual) <= tolerance, `seed=${seed} mode=${mode}: ${name} residual=${residual} mm`);
            }
        },
        {
            topic: shaftOverhungDesignTopic,
            verify(problem, seed, mode) {
                const mm = key => convertUnitValue(problem.system[key], problem.system._u?.[key] || problem.varsDb[key].unit, "mm", problem.varsDb[key].dimension);
                const L = mm("L"), a = mm("a"), Ltot = mm("L_tot");
                const tolerance = Math.max(1e-8, Math.abs(Ltot) * 1e-10);
                assert.ok(L > 0 && a > 0 && Ltot > L, `seed=${seed} mode=${mode}: invalid overhung geometry`);
                assert.ok(Math.abs(Ltot - (L + a)) <= tolerance, `seed=${seed} mode=${mode}: L_tot-L-a=${Ltot - L - a} mm`);
            }
        }
    ];
    let generated = 0;
    for (const { topic, verify } of topics) {
        for (const mode of ["SI", "US", "MIXED"]) {
            for (const seed of seeds) {
                const mastery = seed % 3 === 0 ? 0 : seed % 3 === 1 ? 0.5 : 0.9;
                const problem = withSeededRandom(seed, () => generateProblem(topic, () => mastery, { mode }));
                assert.ok(problem, `topic=${topic.id} seed=${seed} mode=${mode} must produce a problem`);
                assert.equal(validatePhysicalState(problem.system, problem.varsDb), true, `topic=${topic.id} seed=${seed} mode=${mode}: invalid variable domain`);
                assert.equal(validateTopicConstraints(problem.system, topic, problem.varsDb), true, `topic=${topic.id} seed=${seed} mode=${mode}: invalid topic constraint`);
                verify(problem, seed, mode);
                generated++;
            }
        }
    }
    assert.equal(generated, 384);
});
test("linear constraint default tolerance scales with tiny canonical geometry", () => {
    const varsDb = Object.fromEntries(["L", "a", "b"].map(key => [
        key,
        { unit: "mm", dimension: "length" }
    ]));
    const relation = {
        id: "tiny-span",
        constraints: [{
                terms: [
                    { variable: "L", coefficient: 1 },
                    { variable: "a", coefficient: -1 },
                    { variable: "b", coefficient: -1 }
                ],
                equals: 0
            }]
    };
    const inconsistent = { L: 1e-12, a: 0.5e-12, b: 0.4e-12, _u: {} };
    assert.throws(() => validateRelationConstraints(inconsistent, relation, varsDb), error => error instanceof PhysicalDomainError &&
        error.details.constraintType === "linear" &&
        Math.abs(error.details.residual - 1e-13) < 1e-27 &&
        error.details.tolerance < Math.abs(error.details.residual));
    const consistent = { L: 1e-12, a: 0.6e-12, b: 0.4e-12, _u: {} };
    assert.equal(validateRelationConstraints(consistent, relation, varsDb), true);
});
test("neatification recomputes derived linear geometry before rejecting a given snap", () => {
    const varsDb = Object.fromEntries(["x", "y", "z"].map(key => [
        key,
        { unit: "mm", dimension: "length" }
    ]));
    const relation = {
        id: "eq_x_y_z",
        name: "Linear geometry",
        nodes: ["x", "y", "z"],
        baseFormula: "x = y + z",
        constraints: [{
                type: "linear",
                terms: [
                    { variable: "x", coefficient: 1 },
                    { variable: "y", coefficient: -1 },
                    { variable: "z", coefficient: -1 }
                ],
                equals: 0
            }]
    };
    const topic = { id: "linear-geometry", constraints: relation.constraints };
    const source = { x: 3.12, y: 1.11, z: 2.01, _u: { x: "mm", y: "mm", z: "mm" } };
    const snapped = snapProblemGivens(source, ["y", "z"], varsDb, topic, [relation], { givens: ["y", "z"], goalVar: "x" });
    assert.notEqual(snapped.y, source.y, "a stale dependent x must not block snapping y");
    assert.notEqual(snapped.z, source.z, "a stale dependent x must not block snapping z");
});
test("domainless non-abstract physical values must be finite when present", () => {
    const varsDb = {
        x: { unit: "m", dimension: "length" },
        abstractX: { isAbstract: true }
    };
    for (const value of [NaN, Infinity, -Infinity, null, "2"]) {
        assert.throws(() => validatePhysicalState({ x: value }, varsDb), error => error instanceof PhysicalDomainError &&
            error.details.variable === "x" &&
            error.details.reason === "not-finite");
    }
    assert.equal(validatePhysicalState({ x: -2 }, varsDb), true, "finite negative domainless values remain valid");
    assert.equal(validatePhysicalState({ abstractX: NaN }, varsDb), true, "abstract values retain their existing exemption");
    assert.equal(validatePhysicalState({}, varsDb), true, "an absent domainless variable is allowed in a partial state");
});
test("problem generation rejects domainless non-finite values in SI, US, and MIXED modes", () => {
    const validSource = shaftRigidityDeflectionTopic.createSystem({ sys: "SI" });
    const varsDb = {
        ...shaftRigidityDeflectionTopic.varsDb,
        unboundedProbe: { unit: "dimless", dimension: "dimensionless", snap: false }
    };
    for (const mode of ["SI", "US", "MIXED"]) {
        for (const value of [NaN, Infinity, -Infinity]) {
            const invalidTopic = {
                ...shaftRigidityDeflectionTopic,
                varsDb,
                createSystem: ({ sys }) => ({
                    ...shaftRigidityDeflectionTopic.createSystem({ sys }),
                    unboundedProbe: value
                })
            };
            assert.throws(() => generateProblem(invalidTopic, () => 0, { mode }), error => error instanceof PhysicalDomainError &&
                error.details.variable === "unboundedProbe" &&
                error.details.reason === "not-finite", `mode=${mode}, value=${String(value)}`);
        }
    }
    const finiteNegativeTopic = {
        ...shaftRigidityDeflectionTopic,
        varsDb,
        createSystem: ({ sys }) => ({
            ...shaftRigidityDeflectionTopic.createSystem({ sys }),
            unboundedProbe: -2
        })
    };
    const finiteNegativeProblem = generateProblem(finiteNegativeTopic, () => 0, { mode: "SI" });
    assert.ok(finiteNegativeProblem, "finite negative domainless state must remain generatable");
    assert.equal(finiteNegativeProblem.system.unboundedProbe, -2);
});
test("linear constraint tolerance remains finite under large cancelling terms", () => {
    const varsDb = Object.fromEntries(["a", "b", "c"].map(key => [
        key,
        { unit: "mm", dimension: "length" }
    ]));
    const relation = {
        id: "large-cancellation",
        constraints: [{
                terms: [
                    { variable: "a", coefficient: 1 },
                    { variable: "b", coefficient: 1 },
                    { variable: "c", coefficient: 1 }
                ],
                equals: 0
            }]
    };
    const inconsistent = { a: 1e308, b: -1e308, c: 1e300, _u: {} };
    assert.throws(() => validateRelationConstraints(inconsistent, relation, varsDb), error => error instanceof PhysicalDomainError &&
        error.details.residual === 1e300 &&
        Number.isFinite(error.details.tolerance) &&
        error.details.tolerance < Math.abs(error.details.residual));
    const consistent = { a: 1e308, b: -1e308, c: 0, _u: {} };
    assert.equal(validateRelationConstraints(consistent, relation, varsDb), true);
});
test("Air Properties humidity ratio and specific volume match an independent 25°C, 50% RH reference state", () => {
    const pressure = 101.325;
    const vaporPressure = 1.5849;
    const state = {
        t_db: 25,
        P_t: pressure,
        P_v: vaporPressure,
        R_da: getConstantValue("R_da"),
        _u: { t_db: "°C", P_t: "kPa", P_v: "kPa", R_da: "kJ/kg-ΔK" }
    };
    const humidityRelation = AIR_PROPERTIES_RELATIONS.find(item => item.id === "eq_humidity_ratio");
    const volumeRelation = AIR_PROPERTIES_RELATIONS.find(item => item.id === "eq_specific_volume");
    const evaluate = (relation, target) => {
        const rhs = relation.baseFormula.slice(relation.baseFormula.indexOf("=") + 1).trim();
        return evaluatePhysicalAST(parseMathAST(rhs), state, target, AIR_PROPERTIES_VARS_DB, relation.requiredUnits).value;
    };
    // ASHRAE psychrometric reference state: 25°C, 50% RH, 101.325 kPa.
    // Pv=1.5849 kPa; reference W≈0.009883 kg/kg_da and v≈0.858 m³/kg_da.
    const humidityRatio = evaluate(humidityRelation, "W");
    const specificVolume = evaluate(volumeRelation, "v");
    assert.ok(Math.abs(humidityRatio - 0.0098829) <= 2e-6, "humidity ratio must agree with the independent psychrometric reference");
    assert.ok(Math.abs(specificVolume - 0.8580) <= 2e-4, "specific volume must agree with the independent psychrometric reference");
});
test("ventilated-psychrometer coefficient matches the independent pressure-sensitive reference", () => {
    const relation = AIR_PROPERTIES_RELATIONS.find(item => item.id === "eq_carrier_pv");
    assert.ok(relation);
    const rhs = relation.baseFormula.slice(relation.baseFormula.indexOf("=") + 1).trim();
    const evaluate = state => evaluatePhysicalAST(parseMathAST(rhs), state, "P_v", AIR_PROPERTIES_VARS_DB, relation.requiredUnits).value;
    const scaleSI = getConstantValue("T_scale", "SI");
    const scaleUS = getConstantValue("T_scale", "US");
    assert.ok(Math.abs(1 / scaleSI - 0.000662) < 1e-12, "the SI reciprocal scale must encode the ventilated psychrometer coefficient");
    assert.ok(Math.abs(scaleUS / scaleSI - 1.8) < 1e-12, "the US scale must be the same physical temperature interval");
    const si = {
        P_wb: 2.3388, P_t: 101.325, t_db: 30, t_wb: 20, T_scale: scaleSI,
        _u: { P_wb: "kPa", P_t: "kPa", t_db: "°C", t_wb: "°C", T_scale: "ΔK" }
    };
    const us = {
        P_wb: convertUnitValue(2.3388, "kPa", "psi"),
        P_t: convertUnitValue(101.325, "kPa", "psi"),
        t_db: convertUnitValue(30, "°C", "°F"),
        t_wb: convertUnitValue(20, "°C", "°F"),
        T_scale: scaleUS,
        _u: { P_wb: "psi", P_t: "psi", t_db: "°F", t_wb: "°F", T_scale: "Δ°R" }
    };
    const expected = 1.6680285;
    const siVaporPressure = evaluate(si);
    const usVaporPressure = evaluate(us);
    assert.ok(Math.abs(siVaporPressure - expected) < 1e-6, "SI psychrometer reading must match the ASCE ventilated coefficient reference");
    assert.ok(Math.abs(usVaporPressure - siVaporPressure) < 1e-10, "US inputs must produce the same physical vapor pressure through the unit registry");
    const lowerPressure = evaluate({ ...si, P_t: 80 });
    assert.ok(lowerPressure > siVaporPressure, "at fixed dry-/wet-bulb readings, lower total pressure must increase inferred vapor pressure");
    // FAO-56 worked aspirated-psychrometer example: 25.6°C dry bulb,
    // 19.5°C wet bulb, 87.9 kPa pressure, 2.267 kPa saturation pressure.
    const faoExample = {
        P_wb: 2.267, P_t: 87.9, t_db: 25.6, t_wb: 19.5, T_scale: scaleSI,
        _u: { P_wb: "kPa", P_t: "kPa", t_db: "°C", t_wb: "°C", T_scale: "ΔK" }
    };
    assert.ok(Math.abs(evaluate(faoExample) - 1.91204222) < 1e-7, "FAO aspirated-psychrometer worked example must reproduce its independent vapor pressure");
});
test("ventilated-psychrometer reading cannot exceed the simultaneous dry-bulb reading", () => {
    const relation = AIR_PROPERTIES_RELATIONS.find(item => item.id === "eq_carrier_pv");
    assert.equal(relation.name, "Ventilated-Psychrometer Vapor Pressure Equation");
    const valid = { t_db: 30, t_wb: 20, _u: { t_db: "°C", t_wb: "°C" } };
    assert.equal(validateRelationConstraints(valid, relation, AIR_PROPERTIES_VARS_DB), true);
    assert.throws(() => validateRelationConstraints({ ...valid, t_wb: 30.01 }, relation, AIR_PROPERTIES_VARS_DB), error => error instanceof PhysicalDomainError && error.details.operator === "<=");
});
test("malformed physical states and each supported constraint variant retain strict runtime guards", () => {
    assert.throws(() => validatePhysicalState({ L: "not-a-number" }, { L: { name: "Length", unit: "m", dimension: "length", domain: { min: 0 } } }), error => error instanceof PhysicalDomainError && error.details.reason === "not-finite");
    const varsDb = {
        a: { name: "A", unit: "m", dimension: "length", domain: { min: 0 } },
        b: { name: "B", unit: "cm", dimension: "length", domain: { min: 0 } }
    };
    const state = { a: 1, b: 100, _u: { b: "cm" } };
    assert.equal(validateRelationConstraints(state, {
        id: "typed-constraint-variants",
        constraints: [
            { variable: "a", domain: { min: 0 } },
            { terms: [{ variable: "a", coefficient: 1 }, { variable: "b", coefficient: -1 }], equals: 0 },
            { left: "a", operator: "<=", rightVariable: "b" }
        ]
    }, varsDb), true);
    assert.throws(() => validateRelationConstraints({ a: 1, b: 2 }, { id: "malformed-linear", constraints: [
            { terms: [{ variable: "a", coefficient: 1 }, { variable: "missing", coefficient: 1 }] }
        ] }, { a: varsDb.a }), TypeError);
    assert.throws(() => validateRelationConstraints({ a: 1 }, { id: "malformed-relational", constraints: [
            { left: "a", operator: "~=", right: 1 }
        ] }, varsDb), TypeError);
});

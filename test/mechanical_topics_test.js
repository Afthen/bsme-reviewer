/**
 * Independent formula, physical-domain, generation, and hierarchy regressions
 * across Machine Design topics.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "../src/topics/index.js";
import { validateTopic } from "./validator.js";
import { generateProblem } from "../src/core/problem/problem_gen.js";
import { validatePhysicalState, validateTopicConstraints } from "../src/core/physics/physical_constraints.js";
import { evaluatePhysicalAST, convertUnitValue } from "../src/cas/units/index.js";
import { parseMathAST, evalAST } from "../src/cas/ast.js";
import { withSeededRandom } from "./matrix_helpers.js";
import { lookupLewisFormFactor, minimumFullDepthPinionTeeth } from "../src/topics/machine_design/common/gear_form_factors.js";
const TOPIC_PATHS = {
    bevel_gears: [],
    keys_shaft_keys: ["Keys"],
    threaded_bolted_joints_preload: ["Threaded Members", "Bolted Joints"],
    threaded_power_screws_square: ["Threaded Members", "Power Screws"],
    springs_cantilever_leaf: ["Springs"],
    springs_helical_coil: ["Springs"],
    springs_period_frequency: ["Springs"],
    springs_parallel: ["Springs", "Systems"],
    springs_series: ["Springs", "Systems"]
};
function close(actual, expected, label, rel = 1e-9) {
    assert.ok(Number.isFinite(actual), label + " must be finite");
    assert.ok(Math.abs(actual - expected) <= Math.max(1, Math.abs(expected)) * rel, label + ": expected " + expected + ", received " + actual);
}
function evaluateTopicRelation(topic, relationId, system) {
    const relation = topic.solverRelations.find(item => item.id === relationId);
    assert.ok(relation, "Missing relation " + relationId);
    const [lhs, rhs] = relation.baseFormula.split("=");
    assert.ok(lhs && rhs, relationId + " must be a single equality");
    const targetVar = lhs.trim();
    const result = evaluatePhysicalAST(parseMathAST(rhs.trim()), system, targetVar, topic.varsDb, relation.requiredUnits || null);
    assert.equal(result.dimensionalAudit?.status, "consistent", relationId + " dimensional contract");
    return result.value;
}
test("Mechanical Keys, Threaded Members, and Springs use folder-derived recursive paths", () => {
    for (const [id, expectedPath] of Object.entries(TOPIC_PATHS)) {
        const entry = TOPIC_MANIFEST.find(item => item.id === id);
        assert.ok(entry, "Missing generated manifest entry " + id);
        assert.equal(entry.subject, "Machine Design");
        assert.deepEqual(entry.categoryPath, expectedPath, id + " taxonomy");
        assert.equal(entry.category, expectedPath[0] ?? null);
    }
});
test("New topic schemas, SI/US ground truth, and relation graphs validate", async () => {
    for (const id of [
        "bevel_gears",
        "keys_shaft_keys",
        "threaded_power_screws_square",
        "threaded_bolted_joints_preload",
        "springs_cantilever_leaf"
    ]) {
        const topic = await loadTopic(id);
        assert.ok(topic, "Topic must load: " + id);
        const report = validateTopic(topic);
        assert.deepEqual(report.errors, [], id + " validation errors");
        for (const sys of ["SI", "US"]) {
            const state = topic.createSystem({ sys });
            for (const [key, meta] of Object.entries(topic.varsDb)) {
                if (meta.isAbstract)
                    continue;
                assert.ok(Number.isFinite(state[key]), id + "[" + sys + "]." + key + " must be numeric");
                assert.ok(state._u[key], id + "[" + sys + "]._u." + key + " must be declared");
            }
        }
    }
});
test("Cantilever leaf topic declares graduated-length geometry and matches independent deflection oracles", async () => {
    const topic = await loadTopic("springs_cantilever_leaf");
    assert.equal(topic.noun, "graduated-length cantilever leaf spring");
    const deflectionRelation = topic.equations.find(equation => equation.id === "eq_cantilever_leaf_deflection");
    const stressRelation = topic.equations.find(equation => equation.id === "eq_cantilever_leaf_stress");
    assert.ok(deflectionRelation, "graduated-length deflection relation must be in the canonical inventory");
    assert.ok(stressRelation, "graduated-length bending-stress relation must be in the canonical inventory");
    const fixtures = {
        US: { F: 375, L: 13, S: 50000, E: 30e6, delta: 1.25, n: 6 },
        SI: { F: 1800, L: 350, S: 350, E: 207000, delta: 30, n: 6 }
    };
    for (const sys of ["SI", "US"]) {
        const state = topic.createSystem({ sys });
        const fixture = fixtures[sys];
        const t = fixture.S * fixture.L ** 2 / (fixture.delta * fixture.E);
        const b = 6 * fixture.F * fixture.L / (fixture.n * fixture.S * t ** 2);
        close(state.t, t, sys + " independently calculated leaf thickness");
        close(state.b, b, sys + " independently calculated leaf width");
        // Independent textbook oracle for graduated leaves: eq. (vi), p. 869.
        const graduatedStress = 6 * fixture.F * fixture.L / (fixture.n * b * t ** 2);
        const graduatedDeflection = 6 * fixture.F * fixture.L ** 3 /
            (fixture.n * fixture.E * b * t ** 3);
        close(graduatedStress, fixture.S, sys + " graduated-leaf bending stress");
        close(graduatedDeflection, fixture.delta, sys + " graduated-leaf deflection");
        // Same-length leaves use eq. (iv), p. 868: the coefficient is 4, not 6.
        const sameLengthDeflection = 4 * fixture.F * fixture.L ** 3 /
            (fixture.n * fixture.E * b * t ** 3);
        close(sameLengthDeflection, fixture.delta * (2 / 3), sys + " same-length coefficient contrast");
        assert.ok(Math.abs(graduatedDeflection - sameLengthDeflection) >
            Math.abs(graduatedDeflection) * 0.3, sys + " same-length and graduated-length formulas must remain distinct");
        const evaluateRelation = (relation, target) => {
            const expression = relation.baseFormula.split("=")[1].trim();
            return evaluatePhysicalAST(parseMathAST(expression), state, target, topic.varsDb);
        };
        const evaluatedDeflection = evaluateRelation(deflectionRelation, "delta");
        const evaluatedStress = evaluateRelation(stressRelation, "S");
        assert.ok(Number.isFinite(evaluatedDeflection.value), sys + " compiled deflection relation must evaluate");
        assert.ok(Number.isFinite(evaluatedStress.value), sys + " compiled stress relation must evaluate");
        close(evaluatedDeflection.value, fixture.delta, sys + " compiled graduated-leaf deflection");
        close(evaluatedStress.value, fixture.S, sys + " compiled graduated-leaf stress");
    }
});
test("Shaft-key shear, bearing, and torque capacities match independent arithmetic", async () => {
    const topic = await loadTopic("keys_shaft_keys");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        const forceLengthScale = sys === "SI" ? 1000 : 1;
        close(s.F_t, (2 * s.T * forceLengthScale) / s.d_s, sys + " tangential load");
        close(s.tau_k, s.F_t / (s.b * s.L_k), sys + " key shear stress");
        close(s.sigma_c, (2 * s.F_t) / (s.h * s.L_k), sys + " key bearing stress");
        close(s.tau_allow, s.S_sy / s.n_d, sys + " allowable shear stress");
        close(s.sigma_allow, s.S_y / s.n_d, sys + " allowable bearing stress");
        close(s.T_shear, sys === "SI"
            ? (s.tau_allow * s.b * s.L_k * s.d_s) / 2 / 1000
            : (s.tau_allow * s.b * s.L_k * s.d_s) / 2, sys + " shear torque capacity");
        close(s.T_crush, sys === "SI"
            ? (s.sigma_allow * s.h * s.L_k * s.d_s) / 4 / 1000
            : (s.sigma_allow * s.h * s.L_k * s.d_s) / 4, sys + " bearing torque capacity");
        close(s.L_shear, s.F_t / (s.tau_allow * s.b), sys + " required shear length");
        close(s.L_crush, (2 * s.F_t) / (s.sigma_allow * s.h), sys + " required bearing length");
    }
});
test("Shigley square sunk-key case independently validates compiled shear and bearing relations", async () => {
    const topic = await loadTopic("keys_shaft_keys");
    assert.equal(topic.noun, "shaft-and-hub connection secured by a uniformly loaded sunk key");
    // Shigley, Mechanical Engineering Design, 10th ed., Ch. 18,
    // Case Study Part 8: 3240 lbf-in, 1.625-in shaft, 3/8-in square key,
    // 1020 CD steel (S_y=57 ksi), n=2, selected length 0.75 in.
    const T = 3240;
    const d_s = 1.625;
    const b = 0.375;
    const h = 0.375;
    const L_k = 0.75;
    const S_y = 57000;
    const n_d = 2;
    const F_t = 2 * T / d_s;
    const tau_k = F_t / (b * L_k);
    const sigma_c = F_t / ((h / 2) * L_k);
    const S_sy = Math.sqrt(1 / 3) * S_y;
    const tau_allow = S_sy / n_d;
    const sigma_allow = S_y / n_d;
    const T_shear = tau_allow * b * L_k * d_s / 2;
    const T_crush = sigma_allow * h * L_k * d_s / 4;
    const L_shear = F_t / (tau_allow * b);
    const L_crush = F_t / (sigma_allow * (h / 2));
    const n_shear = S_sy / tau_k;
    const n_crush = S_y / sigma_c;
    const state = {
        T, F_t, d_s, b, h, L_k, tau_k, sigma_c, S_sy, S_y, n_d,
        tau_allow, sigma_allow, T_shear, T_crush, L_shear, L_crush,
        n_shear, n_crush,
        _u: {
            T: "lb-in", F_t: "lb_f", d_s: "in", b: "in", h: "in", L_k: "in",
            tau_k: "psi", sigma_c: "psi", S_sy: "psi", S_y: "psi",
            n_d: "dimless", tau_allow: "psi", sigma_allow: "psi",
            T_shear: "lb-in", T_crush: "lb-in", L_shear: "in", L_crush: "in",
            n_shear: "dimless", n_crush: "dimless"
        }
    };
    const relationIds = [
        ["eq_keys_tangential_force", "T", T],
        ["eq_keys_shear_stress", "tau_k", tau_k],
        ["eq_keys_bearing_stress", "sigma_c", sigma_c],
        ["eq_keys_allowable_shear", "tau_allow", tau_allow],
        ["eq_keys_allowable_bearing", "sigma_allow", sigma_allow],
        ["eq_keys_shear_capacity", "T_shear", T_shear],
        ["eq_keys_bearing_capacity", "T_crush", T_crush],
        ["eq_keys_required_shear_length", "L_shear", L_shear],
        ["eq_keys_required_bearing_length", "L_crush", L_crush],
        ["eq_keys_shear_factor_safety", "n_shear", n_shear],
        ["eq_keys_bearing_factor_safety", "n_crush", n_crush]
    ];
    const relationMap = new Map(topic.equations.map(relation => [relation.id, relation]));
    for (const [id, target, expected] of relationIds) {
        const relation = relationMap.get(id);
        assert.ok(relation, "Missing canonical key relation " + id);
        const rhs = relation.baseFormula.split("=")[1].trim();
        const evaluated = evaluatePhysicalAST(parseMathAST(rhs), state, target, topic.varsDb);
        close(evaluated.value, expected, "Shigley oracle compiled relation " + id);
    }
    close(F_t, 3987.6923076923076, "Shigley tangential force");
    close(tau_k / 1000, 14.178461538461539, "Shigley key shear stress in ksi");
    close(sigma_c / 1000, 28.356923076923078, "Shigley key bearing stress in ksi");
    close(n_crush, 2.010091145833333, "Shigley bearing factor of safety");
    close(L_crush, 0.7462348178137652, "Shigley minimum bearing length");
    assert.ok(L_k >= Math.max(L_shear, L_crush), "selected 0.75-in key meets both strength lengths");
    assert.ok(L_k < 1.5 && L_k < 2.0, "selected key fits both stated hub lengths");
    assert.ok(n_crush < n_shear, "bearing governs under the current von-Mises shear-yield basis");
    // Under maximum-shear-stress theory, shear yield is Sy/2 and the square-key
    // shear and bearing factors coincide; this is not the active von-Mises basis.
    const n_shearTresca = (S_y / 2) / tau_k;
    close(n_shearTresca, n_crush, "Shigley square-key Tresca shear/bearing equality");
});
test("Square-thread power screw raising/lowering, efficiency, and self-locking are consistent", async () => {
    const topic = await loadTopic("threaded_power_screws_square");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        const dScale = sys === "SI" ? 1000 : 1;
        close(s.phi_f, Math.atan(s.mu) * 180 / Math.PI, sys + " friction angle");
        close(s.alpha_raise, s.lambda + s.phi_f, sys + " raising resultant angle");
        close(s.alpha_lower, s.phi_f - s.lambda, sys + " lowering resultant angle");
        close(s.T_raise, (s.W * (s.d_m / dScale) / 2) * Math.tan(s.alpha_raise * Math.PI / 180), sys + " raising torque");
        close(s.T_lower, (s.W * (s.d_m / dScale) / 2) * Math.tan(s.alpha_lower * Math.PI / 180), sys + " lowering torque");
        close(s.eta, (s.W * (s.lead / dScale)) / (2 * Math.PI * s.T_raise), sys + " screw efficiency");
        close(s.m_lock, s.mu - Math.tan(s.lambda * Math.PI / 180), sys + " self-locking margin");
        assert.ok(s.m_lock > 0, sys + " illustrative screw must be self-locking");
        assert.ok(s.T_lower > 0, sys + " lowering torque must be positive for self-locking case");
    }
});
test("Preloaded bolted joint load sharing, separation, and proof checks are consistent", async () => {
    const topic = await loadTopic("threaded_bolted_joints_preload");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        close(s.C, s.k_b / (s.k_b + s.k_m), sys + " joint stiffness constant");
        close(s.F_b, s.F_i + s.C * s.P, sys + " bolt load");
        close(s.F_m, s.F_i - (1 - s.C) * s.P, sys + " remaining clamp load");
        close(s.P_sep, s.F_i / (1 - s.C), sys + " separation load");
        close(s.F_p, s.S_p * s.A_t, sys + " proof load");
        close(s.sigma_b, s.F_b / s.A_t, sys + " bolt tensile stress");
        close(s.n_p, s.F_p / s.F_b, sys + " proof factor");
        close(s.n_sep, s.P_sep / s.P, sys + " separation factor");
        assert.ok(s.F_m > 0, sys + " illustrative joint remains clamped");
        assert.ok(s.F_b < s.F_p, sys + " illustrative bolt remains below proof load");
    }
});
test("Leaf springs add beam section mechanics without disturbing the lecture baseline", async () => {
    const topic = await loadTopic("springs_cantilever_leaf");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        const momentScale = sys === "SI" ? 1000 : 1;
        close(s.M, (s.F * s.L) / momentScale, sys + " root bending moment");
        close(s.I, (s.n_leaves * s.b * s.t ** 3) / 12, sys + " second moment of area");
        close(s.Z, s.I / (s.t / 2), sys + " section modulus");
        close(s.S, (s.M * momentScale) / s.Z, sys + " bending stress from section modulus");
        close(s.SPE, sys === "SI" ? (0.5 * s.F * s.delta) / 1000 : 0.5 * s.F * s.delta, sys + " spring strain energy");
        close(s.k, s.F / s.delta, sys + " lecture spring rate");
    }
    const relationIds = new Set(topic.solverRelations.map(relation => relation.id));
    for (const id of [
        "eq_base_spring_rate",
        "eq_base_spring_energy_f_delta",
        "eq_cantilever_leaf_moment",
        "eq_cantilever_leaf_second_moment",
        "eq_cantilever_leaf_section_modulus",
        "eq_cantilever_leaf_stress_from_section"
    ])
        assert.ok(relationIds.has(id), "Leaf spring relation missing: " + id);
    assert.equal(relationIds.has("eq_cantilever_leaf_rate"), false, "Leaf spring should reuse the shared spring-rate law rather than duplicate it");
});
test("Helical coil graph retains the core design coverage and systems remain variadic", async () => {
    const helical = await loadTopic("springs_helical_coil");
    const helicalIds = new Set(helical.solverRelations.map(relation => relation.id));
    for (const id of [
        "eq_spring_index",
        "eq_spring_wahl_factor",
        "eq_spring_bergstrasser",
        "eq_spring_stress_dm",
        "eq_spring_deflection_dm",
        "eq_spring_fl_solid",
        "eq_base_spring_energy_f_delta"
    ])
        assert.ok(helicalIds.has(id), "Helical-coil core relation missing: " + id);
    for (const [id, instantiateKey, expectedDirection] of [
        ["springs_series", "eq_spring_series_stiffness", "series"],
        ["springs_parallel", "eq_spring_parallel_stiffness", "parallel"]
    ]) {
        const topic = await loadTopic(id);
        assert.ok(topic.instantiate, id + " must retain its variadic instantiation API");
        for (const count of [2, 3, 4]) {
            const variant = topic.instantiate(count);
            const relations = new Map(variant.equations.map(relation => [relation.id, relation]));
            assert.ok(relations.has(instantiateKey), id + " " + expectedDirection + " relation at n=" + count);
            const system = variant.createSystem({ sys: "SI" });
            assert.equal(system.sys, "SI");
            for (const key of Object.keys(variant.varsDb)) {
                if (variant.varsDb[key].isAbstract)
                    continue;
                assert.ok(Number.isFinite(system[key]), id + "[" + count + "]." + key + " must be numeric");
                assert.ok(system._u[key], id + "[" + count + "]._u." + key + " must be declared");
            }
        }
    }
});
test("Straight bevel gear geometry, force components, and cone schematic satisfy independent checks", async () => {
    const topic = await loadTopic("bevel_gears");
    assert.ok(topic, "Bevel gear topic must be registered");
    const { createBevelGearSpatialView } = await import("../src/topics/machine_design/bevel_gears/diagram.js");
    for (const sys of ["SI", "US"]) {
        const s = withSeededRandom(8675309, () => topic.createSystem({ sys }));
        const angle1 = s.delta1 * Math.PI / 180;
        const angle2 = s.delta2 * Math.PI / 180;
        close(s.VR, s.T_2 / s.T_1, sys + " teeth ratio");
        close(s.delta1, Math.atan(s.T_1 / s.T_2) * 180 / Math.PI, sys + " pinion cone angle");
        close(s.delta2, 90 - s.delta1, sys + " gear cone angle");
        close(s.delta1 + s.delta2, 90, sys + " shaft-angle closure");
        close(s.D_P1, sys === "SI" ? s.m * s.T_1 : s.T_1 / s.P_d, sys + " pinion pitch diameter");
        close(s.D_P2, sys === "SI" ? s.m * s.T_2 : s.T_2 / s.P_d, sys + " gear pitch diameter");
        close(s.R, s.D_P1 / (2 * Math.sin(angle1)), sys + " cone distance from pinion");
        close(s.R, s.D_P2 / (2 * Math.sin(angle2)), sys + " cone distance from gear");
        const meanPinion = s.D_P1 - s.b * Math.sin(angle1);
        const meanGear = s.D_P2 - s.b * Math.sin(angle2);
        close(s.D_m1, sys === "SI" ? convertUnitValue(meanPinion, "mm", "m") : meanPinion, sys + " mean pinion diameter");
        close(s.D_m2, sys === "SI" ? convertUnitValue(meanGear, "mm", "m") : meanGear, sys + " mean gear diameter");
        assert.equal(s._u.D_m1, sys === "SI" ? "m" : "in", sys + " torque-compatible mean pinion diameter unit");
        close(s.W_t, 2 * s.M_t / s.D_m1, sys + " tangential load");
        close(s.W_r, s.W_t * Math.tan(s.phi * Math.PI / 180) * Math.cos(angle1), sys + " radial load");
        close(s.W_a, s.W_t * Math.tan(s.phi * Math.PI / 180) * Math.sin(angle1), sys + " axial thrust");
        assert.ok(s.b <= s.R / 3, sys + " face width must remain within the cone-distance guideline");
        const maxModuleWidth = sys === "SI" ? 8 * s.m : convertUnitValue(8 * s.m, "mm", "in");
        assert.ok(s.b <= maxModuleWidth, sys + " face width must remain within the module guideline");
        const view = createBevelGearSpatialView(s);
        assert.equal(view.projection.id, "straight-bevel-gear-pitch-cones-projection");
        assert.ok(view.projection.nodes.some(node => node.id === "face-width"));
    }
});
test("Every Machine Design topic generates physically valid, equation-consistent SI, US, and mixed problems", async () => {
    const machineDesign = TOPIC_MANIFEST.filter(entry => entry.subject === "Machine Design");
    assert.ok(machineDesign.length > 0, "Machine Design must expose registered leaf topics");
    for (const entry of machineDesign) {
        const topic = await loadTopic(entry.id);
        assert.ok(topic, `Missing Machine Design topic ${entry.id}`);
        for (const mode of ["SI", "US", "MIXED"]) {
            for (const seed of [31415, 27182]) {
                const problem = withSeededRandom(seed, () => generateProblem(topic, () => 0.5, { mode }));
                const label = `${entry.id} ${mode} seed=${seed}`;
                assert.ok(problem.solution.length > 0, `${label} must produce a solvable problem`);
                assert.ok(problem.givens.length > 0, `${label} must expose givens`);
                validatePhysicalState(problem.system, problem.varsDb, problem.givens);
                validateTopicConstraints(problem.system, topic, problem.varsDb);
                const produced = new Set(problem.solution.map(step => step.targetVar));
                for (const given of problem.givens) {
                    assert.ok(!produced.has(given), `${label}: given ${given} is also a derived answer`);
                    assert.ok(Number.isFinite(problem.system[given]), `${label}: given ${given} must be finite`);
                }
                for (const step of problem.solution) {
                    const { value } = evaluatePhysicalAST(parseMathAST(step.rhsExpr), problem.system, step.targetVar, problem.varsDb, step.requiredUnits);
                    const relativeError = Math.abs(value - step.expectedVal) / (Math.abs(step.expectedVal) || 1);
                    assert.ok(Number.isFinite(value) && relativeError <= 1e-3, `${label}: ${step.targetVar} equation mismatch; expected ${step.expectedVal}, got ${value}`);
                    assert.equal(problem.system[step.targetVar], step.expectedVal, `${label}: solved ${step.targetVar} must match independent ground truth`);
                }
            }
        }
    }
});
test("Spur and helical Buckingham dynamic-load factors use force-per-length units", async () => {
    for (const [id, expectedUnits] of [
        ["spur_gears", { SI: "N/mm", US: "lb_f/in" }],
        ["helical_gears", { SI: "N/mm", US: "lb_f/in" }]
    ]) {
        const topic = await loadTopic(id);
        assert.equal(topic.varsDb.C_d.dimension, "Spring Rate / Stiffness");
        assert.equal(topic.varsDb.C_d.unit, "N/mm");
        for (const sys of ["SI", "US"]) {
            const s = topic.createSystem({ sys });
            assert.equal(s._u.C_d, expectedUnits[sys], id + " " + sys + " deformation-factor unit");
            const psi = sys === "SI" || id === "helical_gears"
                ? s.psi
                : null;
            const angle = id === "helical_gears"
                ? (psi * Math.PI) / 180
                : null;
            const k = sys === "SI" ? 21 : 0.05;
            const b = s.b;
            const factor = b * s.C_d * (id === "helical_gears" ? Math.cos(angle) ** 2 : 1);
            const numerator = k * s.V_m * (s.W_t + factor) *
                (id === "helical_gears" ? Math.cos(angle) : 1);
            const denominator = k * s.V_m + Math.sqrt(s.W_t + factor);
            const expected = s.W_t + numerator / denominator;
            close(s.F_D, expected, id + " " + sys + " Buckingham dynamic load");
        }
    }
});
test("Lewis form factors use pressure angle and helical formative teeth", async () => {
    // Reference values from the 14.5° / 20° Lewis tables.
    close(lookupLewisFormFactor(14.5, 16), 0.255, "14.5° Lewis Y at 16 teeth");
    close(lookupLewisFormFactor(14.5, 20), 0.283, "14.5° Lewis Y at 20 teeth");
    close(lookupLewisFormFactor(20, 16), 0.295, "20° Lewis Y at 16 teeth");
    close(lookupLewisFormFactor(20, 20), 0.320, "20° Lewis Y at 20 teeth");
    assert.equal(minimumFullDepthPinionTeeth(convertUnitValue(20, "°", "rad")), 18);
    assert.equal(minimumFullDepthPinionTeeth(convertUnitValue(14.5, "°", "rad")), 32);
    assert.equal(minimumFullDepthPinionTeeth(Math.PI / 9), 18, "20° represented directly in canonical radians");
    assert.throws(() => minimumFullDepthPinionTeeth(20), RangeError, "degree values must not be silently reinterpreted as radians");
    for (const [id, pressureAngleKey] of [
        ["spur_gears", "phi"],
        ["helical_gears", "phi_n"]
    ]) {
        const topic = await loadTopic(id);
        for (const seed of Array.from({ length: 48 }, (_, index) => 1000 + index)) {
            const system = withSeededRandom(seed, () => topic.createSystem({ sys: "SI" }));
            const formativeTeeth = id === "helical_gears" ? system.T_v : system.T_1;
            assert.ok(formativeTeeth >= minimumFullDepthPinionTeeth(convertUnitValue(system[pressureAngleKey], "°", "rad")), `${id} seed=${seed} must avoid standard full-depth pinion undercut`);
            close(system.Y, lookupLewisFormFactor(system[pressureAngleKey], formativeTeeth), `${id} seed=${seed} Lewis factor`);
        }
    }
});
test("Static failure theories independently reproduce the selected fourth-quadrant criteria", async () => {
    const topic = await loadTopic("stress_static_failure");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        const tauMax = (s.sigma_1 - s.sigma_2) / 2;
        const sigmaVm = Math.sqrt(s.sigma_1 ** 2 - s.sigma_1 * s.sigma_2 + s.sigma_2 ** 2);
        const sigmaSV = s.nu * s.sigma_1 - s.sigma_2;
        const sigmaBH = Math.sqrt(s.sigma_1 ** 2 - 2 * s.nu * s.sigma_1 * s.sigma_2 + s.sigma_2 ** 2);
        close(s.tau_max, tauMax, sys + " Tresca maximum shear");
        close(s.n_MSS, s.S_y / (2 * tauMax), sys + " Tresca safety factor");
        close(s.sigma_vm, sigmaVm, sys + " plane-stress von Mises equivalent");
        close(s.n_DE, s.S_y / sigmaVm, sys + " von Mises safety factor");
        close(s.sigma_SV, sigmaSV, sys + " governing absolute principal-strain equivalent");
        close(s.sigma_BH, sigmaBH, sys + " Beltrami-Haigh equivalent stress");
        close(s.n_BH, s.S_y / sigmaBH, sys + " Beltrami-Haigh safety factor");
        close(s.n_MPS, s.S_ut / s.sigma_1, sys + " Rankine tensile safety factor");
        close(s.n_CM, 1 / (s.sigma_1 / s.S_ut - s.sigma_2 / s.S_uc), sys + " Coulomb-Mohr safety factor");
        close(s.n_MM, 1 / (s.sigma_1 / s.S_ut - (s.sigma_1 + s.sigma_2) / s.S_uc), sys + " modified-Mohr second branch");
        close(s.A_req, (sys === "SI" ? convertUnitValue(s.F, "kN", "N") : s.F) / s.sigma_allow, sys + " required area");
    }
});
test("Fatigue criteria independently reproduce Marin, Basquin, and mean-stress safety factors", async () => {
    const topic = await loadTopic("stress_fatigue");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        const Kf = 1 + s.q * (s.K_t - 1);
        const sigmaA = Kf * s.sigma_a0;
        const sigmaM = Kf * s.sigma_m0;
        const SePrime = 0.5 * s.S_ut;
        const Se = s.k_a * s.k_b * s.k_c * s.k_d * s.k_e * s.k_f_misc * SePrime;
        const basquinA = (s.f_fat * s.S_ut) ** 2 / Se;
        const basquinB = -Math.log((s.f_fat * s.S_ut) / Se) / (3 * Math.log(10));
        const gerberA = sigmaA / Se;
        const gerberB = (sigmaM / s.S_ut) ** 2;
        const gerberN = (-gerberA + Math.sqrt(gerberA ** 2 + 4 * gerberB)) / (2 * gerberB);
        close(s.K_f, Kf, sys + " fatigue notch factor");
        close(s.sigma_a, sigmaA, sys + " local alternating stress");
        close(s.sigma_m, sigmaM, sys + " local mean stress");
        close(s.S_ep, SePrime, sys + " uncorrected endurance limit");
        close(s.S_e, Se, sys + " Marin endurance limit");
        close(s.a_f, basquinA, sys + " Basquin coefficient");
        close(s.b_f, basquinB, sys + " Basquin exponent");
        close(s.S_f, basquinA * s.N_c ** basquinB, sys + " finite-life fatigue strength");
        close(s.n_G, 1 / (sigmaA / Se + sigmaM / s.S_ut), sys + " Goodman factor");
        close(s.n_S, 1 / (sigmaA / Se + sigmaM / s.S_y), sys + " Soderberg factor");
        close(s.n_AE, 1 / Math.hypot(sigmaA / Se, sigmaM / s.S_y), sys + " ASME elliptic factor");
        close(s.n_Gb, gerberN, sys + " Gerber factor");
        close(s.n_y, s.S_y / (sigmaA + sigmaM), sys + " Langer first-cycle yield factor");
    }
});
test("Shigley Example 6-2 independently validates polished-specimen Basquin strength and life", async () => {
    const topic = await loadTopic("stress_fatigue");
    // Budynas & Nisbett, Shigley's Mechanical Engineering Design, 10th ed. (2015),
    // Chapter 6, Example 6-2: polished rotating-beam specimen, 1050 HR steel.
    // Sut=90 kpsi, Se'=45 kpsi, f≈0.86 at 10^3 cycles, Ne=10^6 cycles.
    // This is a separate reference state, not the generated notched-bar fixture.
    const S_ut = 90;
    const S_ep = 45;
    const S_e = 45;
    const f_fat = 0.86;
    const N_c = 1e4;
    const stressAtLife = 55;
    const a_f = (f_fat * S_ut) ** 2 / S_e;
    const b_f = -Math.log((f_fat * S_ut) / S_e) / (3 * Math.log(10));
    const S_f = a_f * N_c ** b_f;
    const life = (stressAtLife / a_f) ** (1 / b_f);
    const state = {
        S_ut, S_ep, S_e, f_fat, N_c, a_f, b_f, S_f,
        _u: {
            S_ut: "ksi", S_ep: "ksi", S_e: "ksi", f_fat: "dimless",
            N_c: "dimless", a_f: "ksi", b_f: "dimless", S_f: "ksi"
        }
    };
    const expectedRelations = [
        ["eq_stress_fat_uncorrected_se", "S_ep", S_ep],
        ["eq_stress_fat_basquin_a", "a_f", a_f],
        ["eq_stress_fat_basquin_b", "b_f", b_f],
        ["eq_stress_fat_sn_life", "S_f", S_f]
    ];
    const relationMap = new Map(topic.equations.map(relation => [relation.id, relation]));
    for (const [id, target, expected] of expectedRelations) {
        const relation = relationMap.get(id);
        assert.ok(relation, "Missing canonical fatigue relation " + id);
        const rhs = relation.baseFormula.split("=")[1].trim();
        const result = evaluatePhysicalAST(parseMathAST(rhs), state, target, topic.varsDb);
        close(result.value, expected, "Shigley Example 6-2 compiled relation " + id);
    }
    close(S_ep, 0.5 * S_ut, "uncorrected polished-specimen endurance limit");
    assert.ok(Math.abs(a_f - 133.1) / 133.1 < 0.0005, "Basquin coefficient matches published 133.1 kpsi");
    assert.ok(Math.abs(b_f - (-0.0785)) / 0.0785 < 0.0002, "Basquin exponent matches published -0.0785");
    assert.ok(Math.abs(S_f - 64.6) / 64.6 < 0.00001, "fatigue strength at 10^4 cycles matches 64.6 kpsi");
    assert.ok(N_c >= 1e3 && N_c <= 1e6, "reference life remains within the stated Basquin interval");
    assert.ok(Math.abs(life - 77500) / 77500 < 0.002, "completely reversed 55-kpsi stress life matches the published 77,500-cycle estimate");
});
test("Mohr-circle transformation independently reproduces 2D and 3D stress invariants", async () => {
    const topic = await loadTopic("stress_transformation_mohr");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        const average = (s.sigma_x + s.sigma_y) / 2;
        const halfDifference = (s.sigma_x - s.sigma_y) / 2;
        const radius = Math.hypot(halfDifference, s.tau_xy);
        const theta2 = convertUnitValue(2 * s.theta, "°", "rad");
        const sigma1 = average + radius;
        const sigma2 = average - radius;
        const vm3d = Math.sqrt(((sigma1 - sigma2) ** 2 + (sigma2 - s.sigma_3) ** 2 + (s.sigma_3 - sigma1) ** 2) / 2);
        close(s.sigma_avg, average, sys + " Mohr center");
        close(s.sigma_diff, halfDifference, sys + " Mohr half-difference");
        close(s.R_c, radius, sys + " Mohr radius");
        close(s.sigma_1, sigma1, sys + " major principal stress");
        close(s.sigma_2, sigma2, sys + " minor principal stress");
        close(s.tau_max_in, radius, sys + " maximum in-plane shear");
        close(s.sigma_xp, average + halfDifference * Math.cos(theta2) + s.tau_xy * Math.sin(theta2), sys + " transformed normal stress");
        close(s.sigma_yp, average - halfDifference * Math.cos(theta2) - s.tau_xy * Math.sin(theta2), sys + " transformed orthogonal normal stress");
        close(s.tau_xyp, -halfDifference * Math.sin(theta2) + s.tau_xy * Math.cos(theta2), sys + " transformed shear stress");
        close(s.sigma_m3d, (sigma1 + sigma2 + s.sigma_3) / 3, sys + " 3D hydrostatic mean");
        close(s.sigma_vm3d, vm3d, sys + " 3D von Mises stress");
        const E = sys === "SI" ? convertUnitValue(s.E, "GPa", "MPa") : s.E;
        close(s.eps_1, (sigma1 - s.nu * (sigma2 + s.sigma_3)) / E, sys + " 3D principal strain");
    }
});
test("Combined axial, bending, and torsion stresses independently reproduce section mechanics", async () => {
    const topic = await loadTopic("stress_combined_loading");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        const d = s.d;
        const A = Math.PI * d ** 2 / 4;
        const c = d / 2;
        const I = Math.PI * d ** 4 / 64;
        const Z = I / c;
        const J = Math.PI * d ** 4 / 32;
        const Zp = Math.PI * d ** 3 / 16;
        const P = sys === "SI" ? convertUnitValue(s.P, "kN", "N") : s.P;
        const V = sys === "SI" ? convertUnitValue(s.V, "kN", "N") : s.V;
        const M = sys === "SI" ? convertUnitValue(s.M, "N-m", "N-mm") : s.M;
        const T = sys === "SI" ? convertUnitValue(s.T, "N-m", "N-mm") : s.T;
        const toDisplayedStress = value => sys === "SI" ? value : convertUnitValue(value, "psi", "ksi");
        const sigmaA = P / A;
        const sigmaB = toDisplayedStress(M / Z);
        const sigmaX = sigmaA + sigmaB;
        const tauT = toDisplayedStress(T / Zp);
        const tauV = (4 * V) / (3 * A);
        const tauMax = Math.hypot(sigmaX / 2, tauT);
        const sigmaVm = Math.hypot(sigmaX, Math.sqrt(3) * tauT);
        close(s.A, A, sys + " circular area");
        close(s.I, I, sys + " area moment");
        close(s.J, J, sys + " polar moment");
        close(s.Z, Z, sys + " section modulus");
        close(s.Z_p, Zp, sys + " polar section modulus");
        close(s.sigma_a, sigmaA, sys + " direct axial stress");
        close(s.sigma_b, sigmaB, sys + " bending stress");
        close(s.sigma_x, sigmaX, sys + " superposed normal stress");
        close(s.tau_t, tauT, sys + " torsional shear");
        close(s.tau_v, tauV, sys + " transverse shear");
        close(s.tau_max, tauMax, sys + " maximum in-plane shear");
        close(s.sigma_vm, sigmaVm, sys + " von Mises stress");
        close(s.n_DE, s.S_y / sigmaVm, sys + " distortion-energy safety factor");
        close(s.n_MSS, s.S_y / (2 * tauMax), sys + " Tresca safety factor");
    }
});
test("Straight bevel gear generator survives broad deterministic SI/US sampling and rejects impossible cones", async () => {
    const topic = await loadTopic("bevel_gears");
    const { createBevelGearSpatialView } = await import("../src/topics/machine_design/bevel_gears/diagram.js");
    for (const sys of ["SI", "US"]) {
        for (let seed = 1; seed <= 64; seed++) {
            const s = withSeededRandom(seed * 7919, () => topic.createSystem({ sys }));
            const d1 = s.delta1 * Math.PI / 180;
            const d2 = s.delta2 * Math.PI / 180;
            assert.ok(Number.isInteger(s.T_1) && Number.isInteger(s.T_2), sys + " tooth counts are integers");
            assert.ok(s.T_1 >= 18 && s.T_2 > s.T_1, sys + " pinion/gear tooth domain");
            assert.ok(s.D_m1 > 0 && s.D_m2 > 0, sys + " mean pitch diameters remain positive");
            assert.ok(s.W_t > 0 && s.W_r > 0 && s.W_a > 0, sys + " force components remain positive");
            close(s.D_P2 / s.D_P1, s.T_2 / s.T_1, sys + " pitch diameter/tooth ratio");
            close(s.n_1 / s.n_2, s.VR, sys + " speed ratio");
            close(s.Sigma, 90, sys + " shaft angle");
            close(s.delta1 + s.delta2, s.Sigma, sys + " pitch cone closure");
            close(s.R, s.D_P1 / (2 * Math.sin(d1)), sys + " pinion cone distance");
            close(s.R, s.D_P2 / (2 * Math.sin(d2)), sys + " gear cone distance");
            assert.ok(s.b <= s.R / 3, sys + " cone-distance face-width limit");
            const maxFaceWidth = sys === "SI" ? 8 * s.m : convertUnitValue(8 * s.m, "mm", "in");
            assert.ok(s.b <= maxFaceWidth, sys + " module face-width limit");
            close(Math.hypot(s.W_r, s.W_a), s.W_t * Math.tan(s.phi * Math.PI / 180), sys + " radial/axial force resultant");
        }
    }
    const valid = withSeededRandom(8675309, () => topic.createSystem({ sys: "SI" }));
    assert.throws(() => createBevelGearSpatialView({ ...valid, b: valid.R / 2 }), /face width/i);
    assert.throws(() => createBevelGearSpatialView({ ...valid, R: valid.R * 1.01 }), /cone distance/i);
    assert.throws(() => createBevelGearSpatialView({ ...valid, delta2: valid.delta2 + 1 }), /right-angle/i);
    assert.throws(() => topic.createSystem({ sys: "MIXED" }), /support SI and US/i);
});
test("synthetic gear strength and wear assumptions project canonically across SI and US", async () => {
    const cases = [
        { id: "spur_gears", strengthKey: "S_n", strengthMPa: 250 },
        { id: "helical_gears", strengthKey: "s", strengthMPa: 140 }
    ];
    for (const item of cases) {
        const topic = await loadTopic(item.id);
        const si = withSeededRandom(17, () => topic.createSystem({ sys: "SI" }));
        const us = withSeededRandom(17, () => topic.createSystem({ sys: "US" }));
        close(si[item.strengthKey], item.strengthMPa, item.id + " canonical SI strength");
        close(us[item.strengthKey], convertUnitValue(item.strengthMPa, "MPa", "psi"), item.id + " registry-projected US strength");
        close(si.k_f, 1.45, item.id + " synthetic dimensionless stress factor");
        close(us.k_f, si.k_f, item.id + " dimensionless factor parity");
        close(si.K_w, 0.55, item.id + " canonical SI wear stress");
        close(us.K_w, convertUnitValue(0.55, "MPa", "psi"), item.id + " registry-projected US wear stress");
        assert.match(si._names[item.strengthKey], /Synthetic Endurance\/Design Strength Assumption/);
        assert.match(si._names.k_f, /Synthetic Stress Reduction Factor/);
        assert.match(si._names.K_w, /Synthetic Wear\/Load-Stress Factor/);
        assert.match(us._names[item.strengthKey], /Synthetic Endurance\/Design Strength Assumption/);
    }
    // Independently compare the complete Lewis beam-strength and wear-load
    // calculations for one identical physical geometry in SI and US frames.
    const mmToIn = value => convertUnitValue(value, "mm", "in");
    const lbToN = value => convertUnitValue(value, "lb_f", "N");
    const moduleMm = 3;
    const normalModuleMm = 3;
    const faceWidthMm = 10;
    const pitchDiameterMm = 60;
    const formFactor = 0.3;
    const ratioFactor = 0.4;
    const kf = 1.45;
    const psiRad = convertUnitValue(20, "°", "rad");
    const cos2 = Math.cos(psiRad) ** 2;
    const spurStrengthSI = 250 * faceWidthMm * moduleMm * formFactor / kf;
    const spurDiametralPitchUS = convertUnitValue(1 / moduleMm, "teeth/mm", "teeth/in");
    const spurStrengthUS = lbToN(convertUnitValue(250, "MPa", "psi") * mmToIn(faceWidthMm) * formFactor /
        (kf * spurDiametralPitchUS));
    close(spurStrengthUS, spurStrengthSI, "spur Lewis beam-strength physical parity");
    const spurWearSI = pitchDiameterMm * faceWidthMm * ratioFactor * 0.55;
    const spurWearUS = lbToN(mmToIn(pitchDiameterMm) * mmToIn(faceWidthMm) * ratioFactor *
        convertUnitValue(0.55, "MPa", "psi"));
    close(spurWearUS, spurWearSI, "spur wear-load physical parity");
    const helicalStrengthSI = 140 * faceWidthMm * normalModuleMm * formFactor / kf;
    const helicalDiametralPitchUS = convertUnitValue(1 / normalModuleMm, "teeth/mm", "teeth/in");
    const helicalStrengthUS = lbToN(convertUnitValue(140, "MPa", "psi") * mmToIn(faceWidthMm) * formFactor /
        (kf * helicalDiametralPitchUS));
    close(helicalStrengthUS, helicalStrengthSI, "helical Lewis beam-strength physical parity");
    const helicalWearSI = pitchDiameterMm * faceWidthMm * ratioFactor * 0.55 / cos2;
    const helicalWearUS = lbToN(mmToIn(pitchDiameterMm) * mmToIn(faceWidthMm) * ratioFactor *
        convertUnitValue(0.55, "MPa", "psi") / cos2);
    close(helicalWearUS, helicalWearSI, "helical wear-load physical parity");
});
test("Historical ASA B17C allowable shear uses the governing minimum on both sides of the 0.60 material ratio", async () => {
    const topic = await loadTopic("shafting_asme_design");
    assert.ok(topic, "Historical ASA B17C shafting topic must load");
    const relation = topic.solverRelations.find(item => item.id === "eq_shaft_asme_ss_base");
    assert.ok(relation, "Governing allowable shear relation must exist");
    const expression = relation.baseFormula.split("=")[1].trim();
    const ast = parseMathAST(expression);
    assert.ok(ast, "Governing allowable shear expression must parse");
    const fixtures = [
        { label: "below boundary", yieldStrength: 300, ultimateStrength: 625, ratio: 0.48, governing: "yield" },
        { label: "at boundary", yieldStrength: 375, ultimateStrength: 625, ratio: 0.60, governing: "equal" },
        { label: "above boundary/current fixture", yieldStrength: 530, ultimateStrength: 625, ratio: 0.848, governing: "ultimate" }
    ];
    for (const fixture of fixtures) {
        const yieldLimit = 0.30 * fixture.yieldStrength;
        const ultimateLimit = 0.18 * fixture.ultimateStrength;
        const expected = Math.min(yieldLimit, ultimateLimit);
        const actual = evalAST(ast, {
            S_sy_lim: yieldLimit,
            S_ut: fixture.ultimateStrength
        });
        close(actual, expected, fixture.label + " independent minimum oracle");
        if (fixture.governing === "yield")
            assert.ok(yieldLimit < ultimateLimit, fixture.label + " yield branch");
        if (fixture.governing === "equal")
            close(yieldLimit, ultimateLimit, fixture.label + " branch equality");
        if (fixture.governing === "ultimate")
            assert.ok(ultimateLimit < yieldLimit, fixture.label + " ultimate branch");
    }
    for (const sys of ["SI", "US"]) {
        const state = withSeededRandom(401, () => topic.createSystem({ sys }));
        close(state.S_sy_lim, 0.30 * state.S_y, sys + " yield shear limit");
        close(state.S_s0, Math.min(state.S_sy_lim, 0.18 * state.S_ut), sys + " ground-truth governing minimum");
        close(state.S_s, state.k_key * state.S_s0, sys + " keyway-adjusted allowable");
        assert.match(state._names.S_y, /Synthetic Exercise Yield Strength/);
        assert.match(state._names.S_ut, /Synthetic Exercise Ultimate Tensile Strength/);
        assert.match(state._names.C_m, /Synthetic ASA B17C Bending Shock Factor/);
        assert.match(state._names.C_t, /Synthetic ASA B17C Torsional Shock Factor/);
        assert.match(state._names.k_key, /Synthetic ASA B17C Keyway Reduction Factor/);
    }
});
test("Beer & Johnston Example 2.06 fixed-end stepped bar matches independent thermal and series-axial oracles", async () => {
    // Beer, Johnston, DeWolf & Mazurek, Mechanics of Materials, 6th ed.,
    // Chapter 2, Example 2.06 / Figures 2.33–2.34. Source extract and
    // independently calculated values are recorded in issue #410 comment 7577053709.
    const thermal = await loadTopic("stress_thermal_stress");
    const thermalState = {
        T_i: 175,
        T_f: 250,
        dT: 75,
        alpha_1: 6.5,
        L: 24,
        eps_th: 0.0004875,
        delta_th: 0.0117,
        _u: {
            T_i: "°F",
            T_f: "°F",
            dT: "Δ°F",
            alpha_1: "uin/(in*Δ°F)",
            L: "in",
            eps_th: "dimless",
            delta_th: "in"
        }
    };
    close(evaluateTopicRelation(thermal, "eq_stress_th_dt", thermalState), 75, "published temperature rise");
    close(evaluateTopicRelation(thermal, "eq_stress_th_strain", thermalState), 0.0004875, "published free thermal strain");
    close(evaluateTopicRelation(thermal, "eq_stress_th_exp_direct", thermalState), 0.0117, "published free thermal expansion");
    const axial = await loadTopic("stress_axial_members");
    const reaction = -11.31; // kip; compressive reaction from the rigid-support compatibility.
    const axialState = {
        P: reaction,
        R_1: reaction,
        R_2: reaction,
        A_1: 0.6,
        A_2: 1.2,
        L_1: 12,
        L_2: 12,
        E_1: 29000,
        E_2: 29000,
        k_1: 1450,
        k_2: 2900,
        k_ser: 966.6666666666666,
        delta_1_ser: -0.0078,
        delta_2_ser: -0.0039,
        delta_ser: -0.0117,
        sigma_1: -18.85,
        sigma_2: -9.425,
        _u: {
            P: "kip",
            R_1: "kip",
            R_2: "kip",
            A_1: "in^2",
            A_2: "in^2",
            L_1: "in",
            L_2: "in",
            E_1: "ksi",
            E_2: "ksi",
            k_1: "kip/in",
            k_2: "kip/in",
            k_ser: "kip/in",
            delta_1_ser: "in",
            delta_2_ser: "in",
            delta_ser: "in",
            sigma_1: "ksi",
            sigma_2: "ksi"
        }
    };
    close(evaluateTopicRelation(axial, "eq_stress_ax_stiff1", axialState), 1450, "segment 1 axial stiffness");
    close(evaluateTopicRelation(axial, "eq_stress_ax_stiff2", axialState), 2900, "segment 2 axial stiffness");
    close(1 / axialState.k_ser, 1 / axialState.k_1 + 1 / axialState.k_2, "series compliance identity");
    close(evaluateTopicRelation(axial, "eq_stress_ax_ser1", axialState), -0.0078, "segment 1 compressive shortening");
    close(evaluateTopicRelation(axial, "eq_stress_ax_ser2", axialState), -0.0039, "segment 2 compressive shortening");
    close(evaluateTopicRelation(axial, "eq_stress_ax_ser_tot", axialState), -0.0117, "total series shortening");
    close(evaluateTopicRelation(axial, "eq_stress_ax_ser_stiff", axialState), -0.0117, "equivalent series-stiffness shortening");
    close(evaluateTopicRelation(axial, "eq_stress_ax_stress1", axialState), -18.85, "segment 1 compressive stress");
    close(evaluateTopicRelation(axial, "eq_stress_ax_stress2", axialState), -9.425, "segment 2 compressive stress");
    assert.ok(axialState.sigma_1 < 0 && axialState.sigma_2 < 0, "both stepped-bar segments must remain in compression");
    close(thermalState.delta_th + axialState.delta_ser, 0, "free thermal expansion must be cancelled by the compressive compatibility reaction");
});
test("NCEES/Hibbeler simply supported rectangular beam fixture matches bending and transverse-shear oracles", async () => {
    // NCEES FE Reference Handbook, "Stresses in Beams" and simply-supported
    // center-load tables; source and provenance note are recorded in issue
    // #410 comment 7577066118. This is a fixture recomputed from handbook
    // equations, not a separately published worked numerical example.
    const topic = await loadTopic("stress_beam_bending_shear");
    const state = {
        F: 1.0, // kN = 1000 N
        V: 0.5, // kN = 500 N
        L: 2.0, // m
        M: 0.5, // kN·m = 500 N·m
        b: 50,
        h: 100,
        A: 5000,
        c: 50,
        I: 4166666.666666667,
        Z: 83333.33333333333,
        sigma_b: 6.0,
        Q_max: 62500,
        tau_avg: 0.1,
        tau_max: 0.15,
        q_flow: 7.5,
        _u: {
            F: "kN",
            V: "kN",
            L: "m",
            M: "kN-m",
            b: "mm",
            h: "mm",
            A: "mm^2",
            c: "mm",
            I: "mm^4",
            Z: "mm^3",
            sigma_b: "MPa",
            Q_max: "mm^3",
            tau_avg: "MPa",
            tau_max: "MPa",
            q_flow: "N/mm"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_beam_mid_shear", state), 0.5, "center-load support shear");
    close(evaluateTopicRelation(topic, "eq_stress_beam_mid_moment", state), 0.5, "center-load maximum bending moment");
    close(evaluateTopicRelation(topic, "eq_stress_beam_rect_area", state), 5000, "rectangular cross-sectional area");
    close(evaluateTopicRelation(topic, "eq_stress_beam_half_depth", state), 50, "extreme-fiber distance");
    close(evaluateTopicRelation(topic, "eq_stress_beam_rect_inertia", state), 4166666.666666667, "rectangular second moment of area");
    close(evaluateTopicRelation(topic, "eq_stress_beam_rect_z", state), 83333.33333333333, "rectangular section modulus");
    close(evaluateTopicRelation(topic, "eq_base_section_modulus", state), 83333.33333333333, "rectangular section modulus from I/c");
    close(evaluateTopicRelation(topic, "eq_base_flexure_stress", state), 6, "extreme-fiber bending stress from Mc/I");
    close(evaluateTopicRelation(topic, "eq_base_flexure_z", state), 6, "extreme-fiber bending stress from M/Z");
    close(evaluateTopicRelation(topic, "eq_stress_beam_rect_q", state), 62500, "first moment of area at the neutral axis");
    close(evaluateTopicRelation(topic, "eq_stress_beam_tau_avg", state), 0.1, "average section shear stress");
    close(evaluateTopicRelation(topic, "eq_stress_beam_tau_rect_max", state), 0.15, "maximum rectangular shear stress");
    close(evaluateTopicRelation(topic, "eq_stress_beam_shear_flow", state), 7.5, "neutral-axis shear flow");
    close(evaluateTopicRelation(topic, "eq_stress_beam_tau_flow", state), 0.15, "shear-flow-derived neutral-axis stress");
    close(evaluateTopicRelation(topic, "eq_stress_beam_tau_vqib", state), 0.15, "VQ/(Ib) neutral-axis stress");
    assert.ok(state.tau_max > state.tau_avg, "rectangular maximum shear must not be confused with average V/A");
    // Beer & Johnston 6th ed., §12.5, Example 12-5: composite cover plate,
    // wide-flange, and channel section. The source inputs and provenance are
    // recorded in issue #410 comment 7577502347.
    const components = [
        { area: 3.0, centroidalI: 0.063, offset: 11.28, expected: 381.7782 },
        { area: 20.8, centroidalI: 1170.0, offset: 1.80, expected: 1237.392 },
        { area: 8.82, centroidalI: 3.94, offset: 8.084, expected: 580.33631392 }
    ];
    const componentInertias = components.map((part, index) => evaluateTopicRelation(topic, "eq_stress_beam_parallel_axis", {
        A: part.area,
        I: part.centroidalI,
        d_y: part.offset,
        I_off: part.expected,
        _u: { A: "in^2", I: "in^4", d_y: "in", I_off: "in^4" }
    }));
    components.forEach((part, index) => close(componentInertias[index], part.expected, "parallel-axis contribution " + (index + 1)));
    close(componentInertias.reduce((sum, value) => sum + value, 0), 2200, "composite centroidal inertia rounded to the source's 2200 in^4", 5e-4);
});
test("Pytel/Hibbeler bolted-connection fixture separates double shear, bearing, and net-section tension", async () => {
    // Textbook sample fixture and source provenance are recorded in issue
    // #410 comment 7577059591. The 10 kip load acts on a 3 in x 0.5 in plate
    // with one 0.5 in hole; the bolt is in double shear.
    const topic = await loadTopic("stress_shear_and_bearing");
    const middlePlate = {
        F: 10,
        d: 0.5,
        n_s: 2,
        n_f: 1,
        t: 0.5,
        w: 3,
        A_s: Math.PI * 0.5 ** 2 / 4,
        tau: 25.4647908947,
        A_b: 0.25,
        sigma_br: 40,
        A_net: 1.25,
        sigma_net: 8,
        _u: {
            F: "kip",
            d: "in",
            n_s: "dimless",
            n_f: "dimless",
            t: "in",
            w: "in",
            A_s: "in^2",
            tau: "ksi",
            A_b: "in^2",
            sigma_br: "ksi",
            A_net: "in^2",
            sigma_net: "ksi"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_sb_shear_area", middlePlate), Math.PI * 0.5 ** 2 / 4, "single fastener shear-plane area");
    close(evaluateTopicRelation(topic, "eq_stress_sb_direct_shear", middlePlate), 25.4647908947, "double-shear bolt average stress");
    close(evaluateTopicRelation(topic, "eq_stress_sb_bearing_area", middlePlate), 0.25, "middle-plate projected bearing area");
    close(evaluateTopicRelation(topic, "eq_stress_sb_bearing_stress", middlePlate), 40, "middle-plate bearing stress");
    close(evaluateTopicRelation(topic, "eq_stress_sb_net_area", middlePlate), 1.25, "net-section area after one hole");
    close(evaluateTopicRelation(topic, "eq_stress_sb_net_stress", middlePlate), 8, "net-section tensile stress");
    // Each outer plate carries half the total load, so its bearing stress is
    // 5 kip / (0.5 in * 0.5 in) = 20 ksi. Do not encode the two outer plates
    // as two fasteners: n_f remains one.
    const outerPlate = {
        ...middlePlate,
        F: 5,
        sigma_br: 20
    };
    close(evaluateTopicRelation(topic, "eq_stress_sb_bearing_stress", outerPlate), 20, "bearing stress in each outer plate");
});
test("Beer & Johnston composite circular shafts and OpenStax power-speed oracle", async () => {
    const topic = await loadTopic("stress_torsion");
    // Beer, Johnston & DeWolf, Mechanics of Materials, 8th ed., Ch. 3:
    // hollow aluminum tube ro/ri = 38/30 mm, G=27 GPa; solid steel
    // shaft r=25 mm, G=77 GPa; both L=0.5 m and share one twist.
    // Source values and scope limitation are recorded in issue #410
    // comment 7577073282. Torque ratio is checked; disputed source torque
    // totals/allowable-load arithmetic are deliberately not asserted.
    const aluminum = {
        D_o: 76,
        D_i: 60,
        G_2: 27e9,
        L_2: 0.5,
        J_2: 2.003e-6,
        k_t2: 108162,
        _u: { D_o: "mm", D_i: "mm", G_2: "Pa", L_2: "m", J_2: "m^4", k_t2: "N-m/rad" }
    };
    const steel = {
        d_1: 50,
        G_1: 77e9,
        L_1: 0.5,
        J_1: 0.614e-6,
        k_t1: 94556,
        _u: { d_1: "mm", G_1: "Pa", L_1: "m", J_1: "m^4", k_t1: "N-m/rad" }
    };
    close(evaluateTopicRelation(topic, "eq_stress_tor_hollow_j", aluminum), Math.PI * ((0.038 ** 4) - (0.030 ** 4)) / 2, "hollow aluminum polar moment");
    close(evaluateTopicRelation(topic, "eq_stress_tor_solid_j", steel), Math.PI * (0.025 ** 4) / 2, "solid steel polar moment");
    close(evaluateTopicRelation(topic, "eq_stress_tor_hollow_stiff", aluminum), 108162, "hollow aluminum torsional stiffness");
    close(evaluateTopicRelation(topic, "eq_stress_tor_solid_stiff", steel), 94556, "solid steel torsional stiffness");
    const kAl = evaluateTopicRelation(topic, "eq_stress_tor_hollow_stiff", aluminum);
    const kSteel = evaluateTopicRelation(topic, "eq_stress_tor_solid_stiff", steel);
    const ratio = kSteel / kAl;
    close(ratio, 0.874, "source composite-shaft torque-sharing ratio", 1e-3);
    const totalTorque = 1000;
    const T_al = totalTorque / (1 + ratio);
    const T_steel = totalTorque - T_al;
    const theta = totalTorque / (kAl + kSteel);
    const composite = {
        T_0: totalTorque,
        T_1: T_steel,
        T_2: T_al,
        k_t1: kSteel,
        k_t2: kAl,
        k_teq: kSteel + kAl,
        theta,
        _u: {
            T_0: "N-m", T_1: "N-m", T_2: "N-m",
            k_t1: "N-m/rad", k_t2: "N-m/rad", k_teq: "N-m/rad",
            theta: "rad"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_tor_keq", composite), kSteel + kAl, "parallel torsional stiffness sum");
    close(evaluateTopicRelation(topic, "eq_stress_tor_equil", composite), totalTorque, "composite torque equilibrium");
    close(evaluateTopicRelation(topic, "eq_stress_tor_twist_eq", composite), theta, "composite junction twist from total torque/equivalent stiffness");
    const steelTwistState = {
        T_1: T_steel, L_1: 0.5, G_1: 77e9, J_1: 0.614e-6,
        theta,
        _u: { T_1: "N-m", L_1: "m", G_1: "Pa", J_1: "m^4", theta: "rad" }
    };
    const aluminumTwistState = {
        T_2: T_al, k_t2: kAl, theta,
        _u: { T_2: "N-m", k_t2: "N-m/rad", theta: "rad" }
    };
    close(evaluateTopicRelation(topic, "eq_stress_tor_solid_twist", steelTwistState), theta, "solid steel segment angle of twist");
    close(evaluateTopicRelation(topic, "eq_stress_tor_hollow_torque", aluminumTwistState), T_al, "hollow aluminum torque from compatible twist");
    close(T_steel / kSteel, T_al / kAl, "both composite members have the same twist");
    // OpenStax University Physics Vol. 1, §10.8, Example 10.19:
    // 90 kW at 300 rpm. NCEES FE Handbook independently gives P=T*omega
    // and the rpm-to-rad/s convention. Provenance: #410 comment 7577511871.
    const n = 300;
    const omega = convertUnitValue(n, "rpm", "rad/s");
    close(omega, 10 * Math.PI, "300 rpm to angular velocity");
    const powerState = {
        P: 90000,
        T_0: 90000 / omega,
        omega,
        _u: { P: "W", T_0: "N-m", omega: "rad/s" }
    };
    close(evaluateTopicRelation(topic, "eq_stress_tor_power", powerState), 90000, "rotational mechanical power");
});
test("Beer & Johnston Problem 2.53 preserves dissimilar-material series-bar thermal compatibility", async () => {
    const axial = await loadTopic("stress_axial_members");
    const thermal = await loadTopic("stress_thermal_stress");
    // Beer, Johnston, DeWolf & Mazurek, Mechanics of Materials, 6th ed.,
    // Problem 2.53. Steel AB: L=24 in, d=0.25 in, E=29e6 psi,
    // alpha=6.5e-6/F. Aluminum BC: L=32 in, d=0.50 in,
    // E=10.4e6 psi, alpha=13.3e-6/F. Temperature rise is 70 F.
    // Source and corrected independent calculation: #410 comments
    // 7577940185 and 7577507614. Inputs below are converted to the topic's
    // canonical SI units; both segments retain their distinct material data.
    const steelThermal = {
        alpha_1: 11.7,
        L: 0.6096,
        dT: 38.888888888888886,
        delta_th: 0.277368,
        _u: {
            alpha_1: "um/(m*Δ°C)", L: "m",
            dT: "Δ°C", delta_th: "mm"
        }
    };
    const aluminumThermal = {
        alpha_1: 23.94,
        L: 0.8128,
        dT: 38.888888888888886,
        delta_th: 0.7567168,
        _u: {
            alpha_1: "um/(m*Δ°C)", L: "m",
            dT: "Δ°C", delta_th: "mm"
        }
    };
    close(evaluateTopicRelation(thermal, "eq_stress_th_exp_direct", steelThermal), 0.277368, "steel free thermal expansion");
    close(evaluateTopicRelation(thermal, "eq_stress_th_exp_direct", aluminumThermal), 0.7567168, "aluminum free thermal expansion");
    const steelState = {
        A_1: 31.669217443593606,
        E_1: 199.94796150188247,
        L_1: 609.6,
        k_1: 10.387459760837271,
        P: -5.567030640829831,
        R_1: -5.567030640829831,
        sigma_1: -175.78680782830617,
        delta_1_ser: -0.5359376372093022,
        _u: {
            A_1: "mm^2", E_1: "GPa", L_1: "mm",
            k_1: "kN/mm", P: "kN", R_1: "kN",
            sigma_1: "MPa", delta_1_ser: "mm"
        }
    };
    const aluminumState = {
        A_2: 126.67686977437442,
        E_2: 71.70547584895095,
        L_2: 812.8,
        k_2: 11.175473949590441,
        P: -5.567030640829831,
        R_2: -5.567030640829831,
        sigma_2: -43.94670195707654,
        delta_2_ser: -0.4981471627906977,
        _u: {
            A_2: "mm^2", E_2: "GPa", L_2: "mm",
            k_2: "kN/mm", P: "kN", R_2: "kN",
            sigma_2: "MPa", delta_2_ser: "mm"
        }
    };
    close(evaluateTopicRelation(axial, "eq_stress_ax_stiff1", steelState), 10.387459760837271, "steel segment axial stiffness");
    close(evaluateTopicRelation(axial, "eq_stress_ax_stiff2", aluminumState), 11.175473949590441, "aluminum segment axial stiffness");
    const kSeries = 5.383533962427289;
    close(1 / kSeries, 1 / steelState.k_1 + 1 / aluminumState.k_2, "series compliance identity");
    const seriesState = {
        k_1: steelState.k_1,
        k_2: aluminumState.k_2,
        k_ser: kSeries,
        delta_1_ser: steelState.delta_1_ser,
        delta_2_ser: aluminumState.delta_2_ser,
        delta_ser: -1.0340848,
        P: -5.567030640829831,
        _u: {
            k_1: "kN/mm", k_2: "kN/mm", k_ser: "kN/mm",
            delta_1_ser: "mm", delta_2_ser: "mm",
            delta_ser: "mm", P: "kN"
        }
    };
    close(evaluateTopicRelation(axial, "eq_stress_ax_ser_tot", seriesState), -1.0340848, "sum of segment mechanical shortenings");
    close(evaluateTopicRelation(axial, "eq_stress_ax_ser_stiff", seriesState), -1.0340848, "equivalent series-stiffness shortening");
    close(evaluateTopicRelation(axial, "eq_stress_ax_ser1", steelState), -0.5359376372093022, "steel mechanical shortening");
    close(evaluateTopicRelation(axial, "eq_stress_ax_ser2", aluminumState), -0.4981471627906977, "aluminum mechanical shortening");
    close(evaluateTopicRelation(axial, "eq_stress_ax_stress1", steelState), -175.78680782830617, "steel compressive stress");
    close(evaluateTopicRelation(axial, "eq_stress_ax_stress2", aluminumState), -43.94670195707654, "aluminum compressive stress");
    const totalMechanical = steelState.delta_1_ser + aluminumState.delta_2_ser;
    const steelNet = steelThermal.delta_th + steelState.delta_1_ser;
    const aluminumNet = aluminumThermal.delta_th + aluminumState.delta_2_ser;
    close(-5.567030640829831, -5.567030640829831, "common compressive force in both series segments");
    close(totalMechanical, -1.0340848, "total mechanical shortening cancels total free thermal expansion");
    close(steelNet, -0.2585696372093022, "steel net segment displacement");
    close(aluminumNet, 0.2585696372093024, "aluminum net segment displacement");
    close(steelNet + aluminumNet, 0, "fixed-support total displacement compatibility");
});
test("Shigley shoulder-fillet chart readouts remain separate from notch-sensitivity factors", async () => {
    const topic = await loadTopic("stress_concentration");
    // Shigley Mechanical Engineering Design, 10th ed., shaft fatigue example,
    // printed pp. 368-369: D/d=1.50, r/d=0.10, Kt=1.68 (bending),
    // Kts=1.42 (torsion), q=0.85, qs=0.88. The chart readouts and separate
    // notch-sensitivity data are documented in #410 comments 7577566644
    // and 7577577578. The topic relations calculate Kf/Kfs; they do not
    // perform the chart lookup or validate interpolation.
    const exampleA = {
        D_maj: 1.65,
        d_min: 1.1,
        r_fil: 0.11,
        ratio_Dd: 1.5,
        ratio_rd: 0.1,
        K_t: 1.68,
        K_ts: 1.42,
        q: 0.85,
        q_s: 0.88,
        K_f: 1.578,
        K_fs: 1.3696,
        _u: {
            D_maj: "in", d_min: "in", r_fil: "in",
            ratio_Dd: "dimless", ratio_rd: "dimless",
            K_t: "dimless", K_ts: "dimless", q: "dimless",
            q_s: "dimless", K_f: "dimless", K_fs: "dimless"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_sc_dd_ratio", exampleA), 1.5, "Shigley example A shoulder diameter ratio");
    close(evaluateTopicRelation(topic, "eq_stress_sc_rd_ratio", exampleA), 0.1, "Shigley example A fillet ratio");
    close(evaluateTopicRelation(topic, "eq_stress_sc_kf", exampleA), 1.578, "example A fatigue normal concentration factor");
    close(evaluateTopicRelation(topic, "eq_stress_sc_kfs", exampleA), 1.3696, "example A fatigue shear concentration factor");
    assert.equal(Math.round(exampleA.K_f * 100) / 100, 1.58);
    assert.equal(Math.round(exampleA.K_fs * 100) / 100, 1.37);
    // Shigley 10th ed., shaft case study, printed p. 368: D/d=2.0/1.625,
    // r/d=0.16/1.625, Kt=1.60, Kts=1.35, q=0.82, qs=0.85.
    // This is a rounded/interpolated geometry ratio, not an exact chart
    // curve label. Do not imply the equations interpolate the source charts.
    const exampleB = {
        D_maj: 2.0,
        d_min: 1.625,
        r_fil: 0.16,
        ratio_Dd: 2 / 1.625,
        ratio_rd: 0.16 / 1.625,
        K_t: 1.60,
        K_ts: 1.35,
        q: 0.82,
        q_s: 0.85,
        K_f: 1.492,
        K_fs: 1.2975,
        _u: {
            D_maj: "in", d_min: "in", r_fil: "in",
            ratio_Dd: "dimless", ratio_rd: "dimless",
            K_t: "dimless", K_ts: "dimless", q: "dimless",
            q_s: "dimless", K_f: "dimless", K_fs: "dimless"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_sc_dd_ratio", exampleB), 2 / 1.625, "Shigley example B shoulder diameter ratio");
    close(evaluateTopicRelation(topic, "eq_stress_sc_rd_ratio", exampleB), 0.16 / 1.625, "Shigley example B fillet ratio");
    close(evaluateTopicRelation(topic, "eq_stress_sc_kf", exampleB), 1.492, "example B fatigue normal concentration factor");
    close(evaluateTopicRelation(topic, "eq_stress_sc_kfs", exampleB), 1.2975, "example B fatigue shear concentration factor");
    assert.equal(Math.round(exampleB.K_f * 100) / 100, 1.49);
    assert.equal(Math.round(exampleB.K_fs * 100) / 100, 1.30);
});
test("Shigley generic titanium-alloy elastic constants satisfy the isotropic E-G-nu identity within table rounding", async () => {
    const topic = await loadTopic("stress_material_properties");
    // Shigley Mechanical Engineering Design, 10th ed., Table A-5,
    // printed p. 1016: generic "Titanium alloys" row E=114 GPa,
    // G=42.4 GPa, nu=0.340. It is not a Ti-6Al-4V-specific row.
    // Shigley Table A-24(c) lists annealed Ti-6Al-4V strengths separately;
    // those values are deliberately not combined with this generic elastic
    // tuple. Source correction/provenance: #410 comment 7577085173.
    const genericTitanium = {
        E: 114,
        G: 42.4,
        nu: 0.340,
        _u: { E: "GPa", G: "GPa", nu: "dimless" }
    };
    const identityE = evaluateTopicRelation(topic, "eq_base_elastic_e_g_nu", genericTitanium);
    close(identityE, 113.632, "isotropic elastic identity from published G and Poisson ratio");
    assert.ok(Math.abs(identityE - 114) / 114 < 0.005, "computed E must agree with the rounded generic titanium-alloy table value");
});
test("MAPTIS annealed Ti-6Al-4V sheet data expose an isotropic-elastic applicability mismatch", async () => {
    const topic = await loadTopic("stress_material_properties");
    // NASA/MSFC EUSO trade-study memorandum, MAPTIS record 30554:
    // Ti-6Al-4V annealed sheet, AMS 6945, A-basis, 0.02–0.025 in.
    // Same-record elastic data: E=110.0 GPa, G=42.7 GPa, nu=0.31.
    // Source and applicability analysis: #410 comment 7607334970.
    // This is a negative applicability fixture, not an exact isotropic oracle:
    // preserve the source tuple and expose the isotropic relation's residual.
    const sourceSI = {
        E: 110.0,
        G: 42.7,
        nu: 0.31,
        _u: { E: "GPa", G: "GPa", nu: "dimless" }
    };
    const predictedSI = evaluateTopicRelation(topic, "eq_base_elastic_e_g_nu", sourceSI);
    close(predictedSI, 111.874, "isotropic E prediction from same-record MAPTIS G and Poisson ratio");
    const residualSI = (predictedSI - sourceSI.E) / sourceSI.E;
    assert.ok(residualSI > 0.017 && residualSI < 0.018, "source E must remain distinct from the isotropic prediction by about 1.70%");
    const sourceUS = {
        E: convertUnitValue(sourceSI.E, "GPa", "ksi"),
        G: convertUnitValue(sourceSI.G, "GPa", "ksi"),
        nu: sourceSI.nu,
        _u: { E: "ksi", G: "ksi", nu: "dimless" }
    };
    const predictedUS = evaluateTopicRelation(topic, "eq_base_elastic_e_g_nu", sourceUS);
    close(convertUnitValue(predictedUS, "ksi", "GPa"), predictedSI, "same MAPTIS isotropic prediction in SI and US");
    const sourceEUS = convertUnitValue(sourceUS.E, "ksi", "GPa");
    close(sourceEUS, sourceSI.E, "same MAPTIS source E in SI and US");
    close((predictedUS - sourceUS.E) / sourceUS.E, residualSI, "same MAPTIS isotropic-identity residual in SI and US");
});
test("Shigley Problem 2-6/2-7 tensile-test data validate engineering and fracture-property relations", async () => {
    const topic = await loadTopic("stress_material_properties");
    // Shigley, Mechanical Engineering Design, 10th ed., Chapter 2,
    // Problems 2-6 and 2-7, printed pp. 80-81. Specimen d0=0.503 in,
    // L0=2 in. Source table includes 1000 lbf / 0.0004 in in the elastic
    // region and final neck area Af=0.1077 in^2 at 14800 lbf. The solution
    // reports A0=0.1987 in^2, E=30.5 Mpsi, Su=85.6 kpsi, and RA=45.8%.
    // Source problem/data: https://www.mechfamily-ju.com/storage/images/files/file_1731443577xeDvd.pdf#page=103
    // Independent solution values: https://studylib.net/doc/28257807/shigley-solution
    const A0 = Math.PI * 0.503 ** 2 / 4;
    const elasticPoint = {
        d_0: 0.503,
        A_0: A0,
        F: 1,
        sigma: 1 / A0,
        L_0: 2,
        delta: 0.0004,
        epsilon: 0.0002,
        eps_t: Math.log(1.0002),
        _u: {
            d_0: "in", A_0: "in^2", F: "kip", sigma: "ksi",
            L_0: "in", delta: "in", epsilon: "dimless", eps_t: "dimless"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_mat_area_0", elasticPoint), A0, "original tensile-specimen area");
    close(evaluateTopicRelation(topic, "eq_stress_mat_eng_stress", elasticPoint), 1 / A0, "engineering stress at 1000 lbf");
    close(evaluateTopicRelation(topic, "eq_stress_mat_eng_strain", elasticPoint), 0.0002, "engineering strain at 1000 lbf");
    close(evaluateTopicRelation(topic, "eq_stress_mat_true_strain", elasticPoint), Math.log(1.0002), "logarithmic strain in uniform elastic deformation");
    const fracture = {
        A_0: 0.1987,
        A_f: 0.1077,
        pct_RA: 45.8,
        eps_f_true: Math.log(0.1987 / 0.1077),
        _u: {
            A_0: "in^2", A_f: "in^2",
            pct_RA: "%", eps_f_true: "dimless"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_mat_pct_ra", fracture), 45.8, "percent reduction in area at fracture", 1e-4);
    close(evaluateTopicRelation(topic, "eq_stress_mat_true_fracture_strain", fracture), 0.61245, "true fracture strain from the measured neck area", 2e-5);
    const ultimate = {
        F: 17,
        A_0: 0.1987,
        sigma: 85.6,
        _u: { F: "kip", A_0: "in^2", sigma: "ksi" }
    };
    close(evaluateTopicRelation(topic, "eq_stress_mat_eng_stress", ultimate), 85.6, "engineering ultimate strength from maximum load", 1e-3);
    // Shigley Problem 2-17 reuses Problem 2-6's E=30.5 Mpsi and
    // 0.2%-offset Sy=45.6 kpsi to calculate modulus of resilience.
    const resilience = {
        E: 30500,
        S_y: 45.6,
        eps_y: 45.6 / 30500,
        u_r: (45.6 ** 2) / (2 * 30500),
        _u: { E: "ksi", S_y: "ksi", eps_y: "dimless", u_r: "ksi" }
    };
    close(evaluateTopicRelation(topic, "eq_stress_mat_yield_strain", resilience), 0.0014950819672131148, "yield strain from Shigley tensile-test result");
    close(evaluateTopicRelation(topic, "eq_stress_mat_resilience_e", resilience), 0.03408786885245902, "modulus of resilience from strength and modulus");
    close(evaluateTopicRelation(topic, "eq_stress_mat_resilience", resilience), 0.03408786885245902, "equivalent triangular stress-strain resilience");
});
test("Hibbeler Fig. 1-25 distinguishes single-bolt shear capacity from plate tear-out capacity", async () => {
    const topic = await loadTopic("stress_shear_and_bearing");
    // Hibbeler, Mechanics of Materials, 11th ed., §1.7, Fig. 1-25,
    // printed p. 73. Plate tear-out: two 20 mm x 15 mm shear planes and
    // allowable shear 30 MPa give P=18 kN. Bolt single shear: d=10 mm,
    // allowable shear 80 MPa gives P=6.28 kN. The source comparison and
    // geometry are documented at #410 comment 7577059591.
    const boltArea = Math.PI * 10 ** 2 / 4;
    const boltCapacity = 80 * boltArea / 1000;
    const bolt = {
        F: boltCapacity,
        d: 10,
        n_s: 1,
        n_f: 1,
        A_s: boltArea,
        tau: 80,
        _u: {
            F: "kN", d: "mm", n_s: "dimless", n_f: "dimless",
            A_s: "mm^2", tau: "MPa"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_sb_shear_area", bolt), boltArea, "single-shear bolt cross-sectional area");
    close(evaluateTopicRelation(topic, "eq_stress_sb_direct_shear", bolt), 80, "single-shear bolt stress at allowable capacity");
    const plate = {
        F: 18,
        e_edge: 20,
        t: 15,
        n_f: 1,
        A_tear: 600,
        tau_tear: 30,
        _u: {
            F: "kN", e_edge: "mm", t: "mm",
            n_f: "dimless", A_tear: "mm^2", tau_tear: "MPa"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_sb_tear_area", plate), 600, "two-plane plate tear-out area");
    close(evaluateTopicRelation(topic, "eq_stress_sb_tear_stress", plate), 30, "plate tear-out stress at allowable capacity");
    close(boltCapacity, 6.283185307179586, "single-shear bolt capacity");
    assert.ok(boltCapacity < 18, "bolt single shear governs before plate tear-out for the source geometry");
    // Adjacent idealized case (not a published numerical source example):
    // two equal-load-sharing bolts in one row, each in single shear. This
    // exercises fastener count independently of the source's one-bolt case.
    const twoFasteners = {
        F: 10,
        d: 10,
        n_s: 1,
        n_f: 2,
        A_s: boltArea,
        tau: 63.6619772368,
        t: 10,
        A_b: 100,
        sigma_br: 50,
        w: 60,
        A_net: 400,
        sigma_net: 25,
        _u: {
            F: "kN", d: "mm", n_s: "dimless", n_f: "dimless",
            A_s: "mm^2", tau: "MPa", t: "mm",
            A_b: "mm^2", sigma_br: "MPa", w: "mm",
            A_net: "mm^2", sigma_net: "MPa"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_sb_direct_shear", twoFasteners), 63.6619772368, "two-fastener equal-load-sharing shear stress");
    close(evaluateTopicRelation(topic, "eq_stress_sb_bearing_area", twoFasteners), 100, "two-fastener projected bearing area per bolt");
    close(evaluateTopicRelation(topic, "eq_stress_sb_bearing_stress", twoFasteners), 50, "two-fastener bearing stress");
    close(evaluateTopicRelation(topic, "eq_stress_sb_net_area", twoFasteners), 400, "net section through two fastener holes");
    close(evaluateTopicRelation(topic, "eq_stress_sb_net_stress", twoFasteners), 25, "two-hole net-section tensile stress");
});
test("Published 50 mm circular-shaft bending/torsion case reproduces principal and von Mises stresses", async () => {
    const topic = await loadTopic("stress_combined_loading");
    // NCEES-style combined-loading worked illustration recorded in #410
    // comment 7577040000: solid circular shaft d=50 mm, M=982 N·m,
    // T=736 N·m. Independent section calculations give sigma_b=80 MPa
    // and tau_t=30 MPa; plane-stress results are sigma_1=90 MPa,
    // sigma_2=-10 MPa, tau_max=50 MPa, and sigma_vm=sqrt(9100) MPa.
    const d = 50;
    const c = 25;
    const I = Math.PI * d ** 4 / 64;
    const J = Math.PI * d ** 4 / 32;
    const section = {
        d, c, I, J,
        A: Math.PI * d ** 2 / 4,
        Z_p: J / c,
        _u: {
            d: "mm", c: "mm", I: "mm^4", J: "mm^4",
            A: "mm^2", Z_p: "mm^3"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_comb_area", section), Math.PI * 50 ** 2 / 4, "solid circular shaft area");
    close(evaluateTopicRelation(topic, "eq_stress_comb_inertia", section), I, "solid circular bending inertia");
    close(evaluateTopicRelation(topic, "eq_stress_comb_polar_j", section), J, "solid circular polar moment");
    close(evaluateTopicRelation(topic, "eq_stress_comb_polar_zp", section), J / c, "solid circular polar section modulus");
    const bending = {
        M: 982,
        c,
        I,
        sigma_b: 80.0205589075155,
        _u: { M: "N-m", c: "mm", I: "mm^4", sigma_b: "MPa" }
    };
    const torsion = {
        T: 736,
        c,
        J,
        tau_t: 29.9873377576026,
        _u: { T: "N-m", c: "mm", J: "mm^4", tau_t: "MPa" }
    };
    close(evaluateTopicRelation(topic, "eq_base_flexure_stress", bending), 80.0205589075155, "outer-fiber bending stress");
    close(evaluateTopicRelation(topic, "eq_stress_comb_torsion_j", torsion), 29.9873377576026, "outer-fiber torsional shear stress");
    const combined = {
        sigma_x: 80.0205589075155,
        tau_t: 29.9873377576026,
        sigma_avg: 40.01027945375775,
        tau_max: 50.00062887360844,
        sigma_1: 90.01090832736619,
        sigma_2: -9.990349419850685,
        sigma_vm: 95.39921973075445,
        _u: {
            sigma_x: "MPa", tau_t: "MPa", sigma_avg: "MPa",
            tau_max: "MPa", sigma_1: "MPa", sigma_2: "MPa",
            sigma_vm: "MPa"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_comb_avg", combined), 40.01027945375775, "Mohr-circle average normal stress");
    close(evaluateTopicRelation(topic, "eq_stress_comb_taumax", combined), 50.00062887360844, "maximum in-plane shear stress");
    close(evaluateTopicRelation(topic, "eq_stress_comb_p1", combined), 90.01090832736619, "major principal stress");
    close(evaluateTopicRelation(topic, "eq_stress_comb_p2", combined), -9.990349419850685, "minor principal stress");
    close(evaluateTopicRelation(topic, "eq_stress_comb_vm", combined), 95.39921973075445, "bending-plus-torsion von Mises stress");
});
test("Subramanian Examples 3.31-3.32 validate yielding-gap and elastic-spring thermal restraint", async () => {
    const topic = await loadTopic("stress_thermal_stress");
    // R. Subramanian, Strength of Materials, 2nd ed., Examples 3.31-3.32,
    // printed pp. 113-114. Example 3.31: steel d=20 mm, L=1.5 m,
    // E=200 GPa, alpha=12 um/(m·°C), 27→50°C; a 0.1 mm support yield
    // reduces the restrained expansion from 0.414 to 0.314 mm and the
    // compressive stress magnitude from 55.2 to 41.9 MPa.
    const yielding = {
        T_i: 27,
        T_f: 50,
        dT: 23,
        alpha_1: 12,
        L: 1.5,
        delta_th: 0.414,
        delta_gap: 0.1,
        delta_res: 0.314,
        eps_res: 0.00020933333333333333,
        E: 200,
        sigma_part: 41.86666666666667,
        sigma_th: 55.2,
        _u: {
            T_i: "°C", T_f: "°C", dT: "Δ°C",
            alpha_1: "um/(m*Δ°C)", L: "m",
            delta_th: "mm", delta_gap: "mm", delta_res: "mm",
            eps_res: "dimless", E: "GPa",
            sigma_part: "MPa", sigma_th: "MPa"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_th_dt", yielding), 23, "temperature rise in yielding-support example");
    close(evaluateTopicRelation(topic, "eq_stress_th_exp_direct", yielding), 0.414, "free thermal expansion before support yields");
    close(evaluateTopicRelation(topic, "eq_stress_th_gap_disp", yielding), 0.314, "expansion remaining after 0.1 mm support yield");
    close(evaluateTopicRelation(topic, "eq_stress_th_gap_strain", yielding), 0.00020933333333333333, "partially restrained strain");
    close(evaluateTopicRelation(topic, "eq_stress_th_gap_stress", yielding), 41.86666666666667, "partially restrained stress magnitude");
    close(evaluateTopicRelation(topic, "eq_stress_th_stress_direct", yielding), 55.2, "fully restrained stress magnitude for comparison");
    // These topic relations represent positive stress magnitudes; the source
    // physical state is compressive because heating is restrained.
    // Example 3.32: steel d=12 mm, L=1.5 m, E=200 GPa,
    // alpha=11.6e-6/°C, ΔT=20°C, spring k=10 kN/mm.
    const area = Math.PI * 12 ** 2 / 4;
    const kBar = area * 200 / 1.5 / 1000;
    const kSpring = 10;
    const kCombined = 1 / (1 / kBar + 1 / kSpring);
    const deltaThermal = 0.348;
    const force = kCombined * deltaThermal;
    const springDeflection = force / kSpring;
    const barShortening = force / kBar;
    const springState = {
        alpha_1: 11.6,
        dT: 20,
        L: 1.5,
        A: area,
        E: 200,
        delta_th: deltaThermal,
        k_b: kBar,
        k_s: kSpring,
        k_comb: kCombined,
        P_el: force,
        delta_sp: springDeflection,
        sigma_el: 18.501059519044425,
        P_app: force,
        delta_mech: barShortening,
        _u: {
            alpha_1: "um/(m*Δ°C)", dT: "Δ°C", L: "m",
            A: "mm^2", E: "GPa", delta_th: "mm",
            k_b: "kN/mm", k_s: "kN/mm", k_comb: "kN/mm",
            P_el: "kN", delta_sp: "mm", sigma_el: "MPa",
            P_app: "kN", delta_mech: "mm"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_th_exp_direct", springState), 0.348, "free expansion before spring restraint");
    close(evaluateTopicRelation(topic, "eq_stress_th_bar_stiff", springState), kBar, "bar axial stiffness");
    close(1 / kCombined, 1 / kBar + 1 / kSpring, "bar/spring series-compliance identity");
    close(evaluateTopicRelation(topic, "eq_stress_th_el_force", springState), force, "spring-restraint force");
    close(evaluateTopicRelation(topic, "eq_stress_th_el_sp_disp", springState), springDeflection, "spring compression");
    close(evaluateTopicRelation(topic, "eq_stress_th_el_stress", springState), 18.501059519044425, "elastic-restraint stress magnitude");
    close(evaluateTopicRelation(topic, "eq_stress_th_mech_disp", springState), barShortening, "bar compression under spring force");
    close(springDeflection + barShortening, deltaThermal, "spring movement plus bar compression equals free thermal expansion");
});
test("Subramanian Example 3.37 validates bonded copper/aluminum parallel-bar thermal interaction", async () => {
    const topic = await loadTopic("stress_thermal_stress");
    // R. Subramanian, Strength of Materials, 2nd ed., Example 3.37,
    // printed pp. 117-118, Fig. 3.35. A 12 mm copper rod and a 20 mm OD,
    // 4 mm-wall aluminum tube are bonded by rigid end plates; L=400 mm,
    // T: 20→60°C. Copper: E=120 GPa, alpha=18e-6/°C. Aluminum:
    // E=70 GPa, alpha=23e-6/°C. Source solution: common extension
    // 0.3287 mm, equal/opposite interaction force 1381 N, copper tension
    // 12.21 MPa, aluminum compression 6.88 MPa.
    // Source: https://studylib.net/doc/27195727/-oxford-higher-education--subramanian--r---strength-of-ma...
    const A_cu = Math.PI * 12 ** 2 / 4;
    const A_al = Math.PI * (20 ** 2 - 12 ** 2) / 4;
    const k_cu = 33.929200658769766;
    const k_al = 35.18583772020568;
    const k_comp = 17.27304760810097;
    const copper = {
        alpha_1: 18,
        dT: 40,
        L: 0.4,
        A: A_cu,
        E: 120,
        k_b: k_cu,
        delta_th: 0.288,
        _u: {
            alpha_1: "um/(m*Δ°C)", dT: "Δ°C", L: "m",
            A: "mm^2", E: "GPa", k_b: "kN/mm", delta_th: "mm"
        }
    };
    const aluminum = {
        alpha_1: 23,
        dT: 40,
        L: 0.4,
        A: A_al,
        E: 70,
        k_b: k_al,
        delta_th: 0.368,
        _u: {
            alpha_1: "um/(m*Δ°C)", dT: "Δ°C", L: "m",
            A: "mm^2", E: "GPa", k_b: "kN/mm", delta_th: "mm"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_th_bar_stiff", copper), k_cu, "copper rod axial stiffness");
    close(evaluateTopicRelation(topic, "eq_stress_th_bar_stiff", aluminum), k_al, "aluminum tube axial stiffness");
    close(evaluateTopicRelation(topic, "eq_stress_th_exp_direct", copper), 0.288, "copper free thermal expansion");
    close(evaluateTopicRelation(topic, "eq_stress_th_exp_direct", aluminum), 0.368, "aluminum free thermal expansion");
    const interaction = {
        alpha_1: 18,
        alpha_2: 23,
        d_alpha: 5,
        L: 0.4,
        dT: 40,
        k_b: k_cu,
        k_2: k_al,
        k_comp,
        P_comp: 1.3818438086480778,
        _u: {
            alpha_1: "um/(m*Δ°C)", alpha_2: "um/(m*Δ°C)",
            d_alpha: "um/(m*Δ°C)", L: "m", dT: "Δ°C",
            k_b: "kN/mm", k_2: "kN/mm", k_comp: "kN/mm",
            P_comp: "kN"
        }
    };
    close(evaluateTopicRelation(topic, "eq_stress_th_dalpha", interaction), 5, "aluminum-minus-copper expansion coefficient");
    close(1 / k_comp, 1 / k_cu + 1 / k_al, "parallel-member interaction compliance identity");
    close(evaluateTopicRelation(topic, "eq_stress_th_comp_force", interaction), 1.3818438086480778, "equal-and-opposite composite interaction force");
    const copperMechanical = 0.04072727272727273;
    const aluminumMechanical = 0.03927272727272728;
    close(0.288 + copperMechanical, 0.32872727272727276, "copper final extension (tension)");
    close(0.368 - aluminumMechanical, 0.3287272727272727, "aluminum final extension (compression)");
    close(0.288 + copperMechanical, 0.368 - aluminumMechanical, "bonded members share a common final extension");
    close(1.3818438086480778 * 1000 / A_cu, 12.218181818181819, "copper tensile stress magnitude");
    close(1.3818438086480778 * 1000 / A_al, 6.872727272727273, "aluminum compressive stress magnitude");
});
test("thermal-restraint and rectangular-beam source states are invariant across SI and US frames", async () => {
    const thermal = await loadTopic("stress_thermal_stress");
    const beam = await loadTopic("stress_beam_bending_shear");
    // Same Subramanian Example 3.31 physical state, expressed in SI and US.
    const thermalSI = {
        alpha_1: 12, dT: 23, L: 1.5, delta_th: 0.414,
        delta_gap: 0.1, delta_res: 0.314,
        E: 200, eps_res: 0.00020933333333333333,
        sigma_part: 41.86666666666667,
        _u: {
            alpha_1: "um/(m*Δ°C)", dT: "Δ°C", L: "m",
            delta_th: "mm", delta_gap: "mm", delta_res: "mm",
            E: "GPa", eps_res: "dimless", sigma_part: "MPa"
        }
    };
    const thermalUS = {
        alpha_1: convertUnitValue(12, "um/(m*Δ°C)", "uin/(in*Δ°F)"),
        dT: convertUnitValue(23, "Δ°C", "Δ°F"),
        L: convertUnitValue(1.5, "m", "in"),
        delta_th: convertUnitValue(0.414, "mm", "in"),
        delta_gap: convertUnitValue(0.1, "mm", "in"),
        delta_res: convertUnitValue(0.314, "mm", "in"),
        E: convertUnitValue(200, "GPa", "ksi"),
        eps_res: 0.00020933333333333333,
        sigma_part: convertUnitValue(41.86666666666667, "MPa", "ksi"),
        _u: {
            alpha_1: "uin/(in*Δ°F)", dT: "Δ°F", L: "in",
            delta_th: "in", delta_gap: "in", delta_res: "in",
            E: "ksi", eps_res: "dimless", sigma_part: "ksi"
        }
    };
    const thermalSIExpansion = evaluateTopicRelation(thermal, "eq_stress_th_exp_direct", thermalSI);
    const thermalUSExpansion = evaluateTopicRelation(thermal, "eq_stress_th_exp_direct", thermalUS);
    close(convertUnitValue(thermalUSExpansion, "in", "mm"), thermalSIExpansion, "SI/US free thermal expansion equivalence");
    const thermalSIDisplacement = evaluateTopicRelation(thermal, "eq_stress_th_gap_disp", thermalSI);
    const thermalUSDisplacement = evaluateTopicRelation(thermal, "eq_stress_th_gap_disp", thermalUS);
    close(convertUnitValue(thermalUSDisplacement, "in", "mm"), thermalSIDisplacement, "SI/US restrained-displacement equivalence");
    const thermalSIStress = evaluateTopicRelation(thermal, "eq_stress_th_gap_stress", thermalSI);
    const thermalUSStress = evaluateTopicRelation(thermal, "eq_stress_th_gap_stress", thermalUS);
    close(convertUnitValue(thermalUSStress, "ksi", "MPa"), thermalSIStress, "SI/US partially restrained stress equivalence");
    // Same NCEES/Hibbeler rectangular center-load beam fixture in SI and US.
    const beamSI = {
        F: 1, V: 0.5, L: 2, M: 0.5,
        b: 50, h: 100, A: 5000, c: 50,
        I: 4166666.666666667, Z: 83333.33333333333,
        sigma_b: 6, Q_max: 62500, tau_avg: 0.1, tau_max: 0.15, q_flow: 7.5,
        _u: {
            F: "kN", V: "kN", L: "m", M: "kN-m",
            b: "mm", h: "mm", A: "mm^2", c: "mm",
            I: "mm^4", Z: "mm^3", sigma_b: "MPa",
            Q_max: "mm^3", tau_avg: "MPa", tau_max: "MPa",
            q_flow: "N/mm"
        }
    };
    const beamUS = {
        F: convertUnitValue(beamSI.F, "kN", "kip"),
        V: convertUnitValue(beamSI.V, "kN", "kip"),
        L: convertUnitValue(beamSI.L, "m", "in"),
        M: convertUnitValue(beamSI.M, "kN-m", "lb_f-in"),
        b: convertUnitValue(beamSI.b, "mm", "in"),
        h: convertUnitValue(beamSI.h, "mm", "in"),
        A: convertUnitValue(beamSI.A, "mm^2", "in^2"),
        c: convertUnitValue(beamSI.c, "mm", "in"),
        I: convertUnitValue(beamSI.I, "mm^4", "in^4"),
        Z: convertUnitValue(beamSI.Z, "mm^3", "in^3"),
        sigma_b: convertUnitValue(beamSI.sigma_b, "MPa", "ksi"),
        Q_max: convertUnitValue(beamSI.Q_max, "mm^3", "in^3"),
        tau_avg: convertUnitValue(beamSI.tau_avg, "MPa", "ksi"),
        tau_max: convertUnitValue(beamSI.tau_max, "MPa", "ksi"),
        q_flow: convertUnitValue(beamSI.q_flow, "N/mm", "lb_f/in"),
        _u: {
            F: "kip", V: "kip", L: "in", M: "lb_f-in",
            b: "in", h: "in", A: "in^2", c: "in",
            I: "in^4", Z: "in^3", sigma_b: "ksi",
            Q_max: "in^3", tau_avg: "ksi", tau_max: "ksi",
            q_flow: "lb_f/in"
        }
    };
    const beamComparisons = [
        ["eq_stress_beam_mid_shear", "V", "kip", "kN"],
        ["eq_stress_beam_mid_moment", "M", "lb_f-in", "kN-m"],
        ["eq_stress_beam_rect_inertia", "I", "in^4", "mm^4"],
        ["eq_base_flexure_stress", "sigma_b", "ksi", "MPa"],
        ["eq_stress_beam_rect_q", "Q_max", "in^3", "mm^3"],
        ["eq_stress_beam_tau_rect_max", "tau_max", "ksi", "MPa"],
        ["eq_stress_beam_shear_flow", "q_flow", "lb_f/in", "N/mm"]
    ];
    for (const [relation, key, usUnit, siUnit] of beamComparisons) {
        const siValue = evaluateTopicRelation(beam, relation, beamSI);
        const usValue = evaluateTopicRelation(beam, relation, beamUS);
        close(convertUnitValue(usValue, usUnit, siUnit), siValue, "SI/US equivalence for " + relation, 1e-7);
    }
});
test("connection, material-property, and stress-concentration source states are invariant across SI and US frames", async () => {
    const connection = await loadTopic("stress_shear_and_bearing");
    const material = await loadTopic("stress_material_properties");
    const concentration = await loadTopic("stress_concentration");
    const boltSI = {
        F: 80 * Math.PI * 10 ** 2 / 4 / 1000,
        d: 10, n_s: 1, n_f: 1,
        A_s: Math.PI * 10 ** 2 / 4, tau: 80,
        _u: { F: "kN", d: "mm", n_s: "dimless", n_f: "dimless", A_s: "mm^2", tau: "MPa" }
    };
    const boltUS = {
        F: convertUnitValue(boltSI.F, "kN", "kip"),
        d: convertUnitValue(boltSI.d, "mm", "in"),
        n_s: 1, n_f: 1,
        A_s: convertUnitValue(boltSI.A_s, "mm^2", "in^2"),
        tau: convertUnitValue(boltSI.tau, "MPa", "ksi"),
        _u: { F: "kip", d: "in", n_s: "dimless", n_f: "dimless", A_s: "in^2", tau: "ksi" }
    };
    const boltTauSI = evaluateTopicRelation(connection, "eq_stress_sb_direct_shear", boltSI);
    const boltTauUS = evaluateTopicRelation(connection, "eq_stress_sb_direct_shear", boltUS);
    close(convertUnitValue(boltTauUS, "ksi", "MPa"), boltTauSI, "single-shear bolt SI/US stress equivalence");
    const tearSI = {
        F: 18, e_edge: 20, t: 15, n_f: 1,
        A_tear: 600, tau_tear: 30,
        _u: { F: "kN", e_edge: "mm", t: "mm", n_f: "dimless", A_tear: "mm^2", tau_tear: "MPa" }
    };
    const tearUS = {
        F: convertUnitValue(18, "kN", "kip"),
        e_edge: convertUnitValue(20, "mm", "in"),
        t: convertUnitValue(15, "mm", "in"),
        n_f: 1,
        A_tear: convertUnitValue(600, "mm^2", "in^2"),
        tau_tear: convertUnitValue(30, "MPa", "ksi"),
        _u: { F: "kip", e_edge: "in", t: "in", n_f: "dimless", A_tear: "in^2", tau_tear: "ksi" }
    };
    const tearStressSI = evaluateTopicRelation(connection, "eq_stress_sb_tear_stress", tearSI);
    const tearStressUS = evaluateTopicRelation(connection, "eq_stress_sb_tear_stress", tearUS);
    close(convertUnitValue(tearStressUS, "ksi", "MPa"), tearStressSI, "plate tear-out SI/US stress equivalence");
    const titaniumSI = { E: 114, G: 42.4, nu: 0.340,
        _u: { E: "GPa", G: "GPa", nu: "dimless" } };
    const titaniumUS = {
        E: convertUnitValue(114, "GPa", "ksi"),
        G: convertUnitValue(42.4, "GPa", "ksi"),
        nu: 0.340,
        _u: { E: "ksi", G: "ksi", nu: "dimless" }
    };
    const Esi = evaluateTopicRelation(material, "eq_base_elastic_e_g_nu", titaniumSI);
    const Eus = evaluateTopicRelation(material, "eq_base_elastic_e_g_nu", titaniumUS);
    close(convertUnitValue(Eus, "ksi", "GPa"), Esi, "generic titanium elastic identity SI/US equivalence");
    const notchSI = {
        D_maj: 41.91, d_min: 27.94, r_fil: 2.794,
        ratio_Dd: 1.5, ratio_rd: 0.1,
        K_t: 1.68, K_ts: 1.42, q: 0.85, q_s: 0.88,
        K_f: 1.578, K_fs: 1.3696,
        _u: {
            D_maj: "mm", d_min: "mm", r_fil: "mm",
            ratio_Dd: "dimless", ratio_rd: "dimless",
            K_t: "dimless", K_ts: "dimless", q: "dimless",
            q_s: "dimless", K_f: "dimless", K_fs: "dimless"
        }
    };
    const notchUS = {
        D_maj: 1.65, d_min: 1.1, r_fil: 0.11,
        ratio_Dd: 1.5, ratio_rd: 0.1,
        K_t: 1.68, K_ts: 1.42, q: 0.85, q_s: 0.88,
        K_f: 1.578, K_fs: 1.3696,
        _u: {
            D_maj: "in", d_min: "in", r_fil: "in",
            ratio_Dd: "dimless", ratio_rd: "dimless",
            K_t: "dimless", K_ts: "dimless", q: "dimless",
            q_s: "dimless", K_f: "dimless", K_fs: "dimless"
        }
    };
    for (const [relation, expected] of [
        ["eq_stress_sc_dd_ratio", 1.5],
        ["eq_stress_sc_rd_ratio", 0.1],
        ["eq_stress_sc_kf", 1.578],
        ["eq_stress_sc_kfs", 1.3696]
    ]) {
        close(evaluateTopicRelation(concentration, relation, notchSI), expected, "SI stress-concentration " + relation);
        close(evaluateTopicRelation(concentration, relation, notchUS), expected, "US stress-concentration " + relation);
    }
});
test("axial, torsion, and combined-loading source states are invariant across SI and US frames", async () => {
    const axial = await loadTopic("stress_axial_members");
    const torsion = await loadTopic("stress_torsion");
    const combined = await loadTopic("stress_combined_loading");
    // Same Beer & Johnston Problem 2.53 steel/aluminum series-bar state.
    const axialSI = {
        A_1: 31.669217443593606, E_1: 199.94796150188247,
        L_1: 609.6, k_1: 10.387459760837271,
        P: -5.567030640829831, R_1: -5.567030640829831,
        sigma_1: -175.78680782830617, delta_1_ser: -0.5359376372093022,
        A_2: 126.67686977437442, E_2: 71.70547584895095,
        L_2: 812.8, k_2: 11.175473949590441,
        R_2: -5.567030640829831,
        sigma_2: -43.94670195707654, delta_2_ser: -0.4981471627906977,
        _u: {
            A_1: "mm^2", E_1: "GPa", L_1: "mm", k_1: "kN/mm",
            P: "kN", R_1: "kN", sigma_1: "MPa", delta_1_ser: "mm",
            A_2: "mm^2", E_2: "GPa", L_2: "mm", k_2: "kN/mm",
            R_2: "kN", sigma_2: "MPa", delta_2_ser: "mm"
        }
    };
    const axialUS = {
        A_1: convertUnitValue(axialSI.A_1, "mm^2", "in^2"),
        E_1: convertUnitValue(axialSI.E_1, "GPa", "ksi"),
        L_1: convertUnitValue(axialSI.L_1, "mm", "in"),
        k_1: convertUnitValue(axialSI.k_1, "kN/mm", "kip/in"),
        P: convertUnitValue(axialSI.P, "kN", "kip"),
        R_1: convertUnitValue(axialSI.R_1, "kN", "kip"),
        sigma_1: convertUnitValue(axialSI.sigma_1, "MPa", "ksi"),
        delta_1_ser: convertUnitValue(axialSI.delta_1_ser, "mm", "in"),
        A_2: convertUnitValue(axialSI.A_2, "mm^2", "in^2"),
        E_2: convertUnitValue(axialSI.E_2, "GPa", "ksi"),
        L_2: convertUnitValue(axialSI.L_2, "mm", "in"),
        k_2: convertUnitValue(axialSI.k_2, "kN/mm", "kip/in"),
        R_2: convertUnitValue(axialSI.R_2, "kN", "kip"),
        sigma_2: convertUnitValue(axialSI.sigma_2, "MPa", "ksi"),
        delta_2_ser: convertUnitValue(axialSI.delta_2_ser, "mm", "in"),
        _u: {
            A_1: "in^2", E_1: "ksi", L_1: "in", k_1: "kip/in",
            P: "kip", R_1: "kip", sigma_1: "ksi", delta_1_ser: "in",
            A_2: "in^2", E_2: "ksi", L_2: "in", k_2: "kip/in",
            R_2: "kip", sigma_2: "ksi", delta_2_ser: "in"
        }
    };
    for (const [relation, key, usUnit, siUnit] of [
        ["eq_stress_ax_stiff1", "k_1", "kip/in", "kN/mm"],
        ["eq_stress_ax_ser1", "delta_1_ser", "in", "mm"],
        ["eq_stress_ax_stress1", "sigma_1", "ksi", "MPa"],
        ["eq_stress_ax_stiff2", "k_2", "kip/in", "kN/mm"],
        ["eq_stress_ax_ser2", "delta_2_ser", "in", "mm"],
        ["eq_stress_ax_stress2", "sigma_2", "ksi", "MPa"]
    ]) {
        const siValue = evaluateTopicRelation(axial, relation, axialSI);
        const usValue = evaluateTopicRelation(axial, relation, axialUS);
        close(convertUnitValue(usValue, usUnit, siUnit), siValue, "SI/US axial equivalence for " + relation, 1e-7);
    }
    // Same Beer & Johnston composite-shaft solid-steel segment, using the
    // same 1 kN·m total-torque compatibility state in both unit frames.
    const kSteel = 94556;
    const kAl = 108162;
    const ratio = kSteel / kAl;
    const Tsteel = 1000 * ratio / (1 + ratio);
    const theta = Tsteel * 0.5 / (77e9 * 0.614e-6);
    const torsionSI = {
        T_1: Tsteel, L_1: 0.5, G_1: 77e9, J_1: 0.614e-6,
        theta,
        _u: { T_1: "N-m", L_1: "m", G_1: "Pa", J_1: "m^4", theta: "rad" }
    };
    const torsionUS = {
        T_1: convertUnitValue(Tsteel, "N-m", "lb_f-in"),
        L_1: convertUnitValue(0.5, "m", "in"),
        G_1: convertUnitValue(77e9, "Pa", "ksi"),
        J_1: convertUnitValue(0.614e-6, "m^4", "in^4"),
        theta,
        _u: { T_1: "lb_f-in", L_1: "in", G_1: "ksi", J_1: "in^4", theta: "rad" }
    };
    const twistSI = evaluateTopicRelation(torsion, "eq_stress_tor_solid_twist", torsionSI);
    const twistUS = evaluateTopicRelation(torsion, "eq_stress_tor_solid_twist", torsionUS);
    close(twistUS, twistSI, "SI/US solid-shaft twist equivalence");
    // Same published circular-shaft combined bending/torsion state.
    const d = 50, c = 25;
    const I = Math.PI * d ** 4 / 64;
    const J = Math.PI * d ** 4 / 32;
    const sigma = 80.0205589075155;
    const tau = 29.9873377576026;
    const combinedSI = {
        M: 982, T: 736, c, I, J,
        sigma_x: sigma, tau_t: tau,
        sigma_avg: sigma / 2,
        tau_max: Math.sqrt((sigma / 2) ** 2 + tau ** 2),
        sigma_1: sigma / 2 + Math.sqrt((sigma / 2) ** 2 + tau ** 2),
        sigma_2: sigma / 2 - Math.sqrt((sigma / 2) ** 2 + tau ** 2),
        sigma_vm: Math.sqrt(sigma ** 2 + 3 * tau ** 2),
        _u: {
            M: "N-m", T: "N-m", c: "mm", I: "mm^4", J: "mm^4",
            sigma_x: "MPa", tau_t: "MPa", sigma_avg: "MPa",
            tau_max: "MPa", sigma_1: "MPa", sigma_2: "MPa", sigma_vm: "MPa"
        }
    };
    const combinedUS = {
        M: convertUnitValue(982, "N-m", "lb_f-in"),
        T: convertUnitValue(736, "N-m", "lb_f-in"),
        c: convertUnitValue(c, "mm", "in"),
        I: convertUnitValue(I, "mm^4", "in^4"),
        J: convertUnitValue(J, "mm^4", "in^4"),
        sigma_x: convertUnitValue(sigma, "MPa", "ksi"),
        tau_t: convertUnitValue(tau, "MPa", "ksi"),
        sigma_avg: convertUnitValue(sigma / 2, "MPa", "ksi"),
        tau_max: convertUnitValue(combinedSI.tau_max, "MPa", "ksi"),
        sigma_1: convertUnitValue(combinedSI.sigma_1, "MPa", "ksi"),
        sigma_2: convertUnitValue(combinedSI.sigma_2, "MPa", "ksi"),
        sigma_vm: convertUnitValue(combinedSI.sigma_vm, "MPa", "ksi"),
        _u: {
            M: "lb_f-in", T: "lb_f-in", c: "in", I: "in^4", J: "in^4",
            sigma_x: "ksi", tau_t: "ksi", sigma_avg: "ksi",
            tau_max: "ksi", sigma_1: "ksi", sigma_2: "ksi", sigma_vm: "ksi"
        }
    };
    for (const [relation, key] of [
        ["eq_stress_comb_p1", "sigma_1"],
        ["eq_stress_comb_p2", "sigma_2"],
        ["eq_stress_comb_vm", "sigma_vm"]
    ]) {
        const siValue = evaluateTopicRelation(combined, relation, combinedSI);
        const usValue = evaluateTopicRelation(combined, relation, combinedUS);
        close(convertUnitValue(usValue, "ksi", "MPa"), siValue, "SI/US combined-loading equivalence for " + relation, 1e-7);
    }
});
test("NCEES/Hibbeler T-section shear-flow fixture preserves web-width and neutral-axis geometry", async () => {
    const beam = await loadTopic("stress_beam_bending_shear");
    // NCEES FE Reference Handbook 10.0, "Stresses in Beams," printed p. 140:
    // q = VQ/I and tau_xy = VQ/(I b), with b the local width at the NA.
    // Source: https://www.cee.msstate.edu/wp-content/uploads/fe-handbook-10-0-1.pdf#page=140
    // This is an independently recomputed handbook-equation fixture, not a
    // separately published worked numerical example. The T section has a
    // 100 x 20 mm flange and a 10 x 80 mm web below it (100 mm overall depth).
    const flangeArea = 100 * 20;
    const webArea = 10 * 80;
    const neutralAxis = (flangeArea * 90 + webArea * 40) / (flangeArea + webArea);
    const inertia = (100 * 20 ** 3) / 12 + flangeArea * (90 - neutralAxis) ** 2 +
        (10 * 80 ** 3) / 12 + webArea * (neutralAxis - 40) ** 2;
    const webAboveNa = 10 * (80 - neutralAxis);
    const firstMoment = flangeArea * (90 - neutralAxis) +
        webAboveNa * ((neutralAxis + 80) / 2 - neutralAxis);
    close(neutralAxis, 75.71428571428571, "T-section neutral axis from bottom");
    close(inertia, 1921904.7619047621, "T-section centroidal second moment");
    close(firstMoment, 28663.265306122463, "T-section first moment above neutral axis");
    const stateSI = {
        V: 5,
        Q_max: firstMoment,
        I: inertia,
        b: 10,
        _u: { V: "kN", Q_max: "mm^3", I: "mm^4", b: "mm", q_flow: "N/mm", tau_max: "MPa" }
    };
    const shearFlowSI = evaluateTopicRelation(beam, "eq_stress_beam_shear_flow", stateSI);
    const shearStressSI = evaluateTopicRelation(beam, "eq_stress_beam_tau_vqib", stateSI);
    const shearStressFromFlowSI = evaluateTopicRelation(beam, "eq_stress_beam_tau_flow", {
        ...stateSI,
        q_flow: shearFlowSI
    });
    close(shearFlowSI, 74.56994195101235, "T-section neutral-axis shear flow");
    close(shearStressSI, 7.456994195101235, "T-section web shear stress at neutral axis");
    close(shearStressFromFlowSI, shearStressSI, "q/b and VQ/(Ib) must agree at the same web location");
    // Gross-area average shear is not the local web stress at the neutral axis.
    const averageShearSI = evaluateTopicRelation(beam, "eq_stress_beam_tau_avg", {
        V: 5, A: flangeArea + webArea,
        _u: { V: "kN", A: "mm^2", tau_avg: "MPa" }
    });
    close(averageShearSI, 1.7857142857142858, "T-section gross-area average shear");
    if (Math.abs(averageShearSI - shearStressSI) < 1) {
        throw new Error("T-section local web shear must not be replaced by gross-area average shear");
    }
    // Express the same physical T-section and shear force in US units.
    const stateUS = {
        V: convertUnitValue(5, "kN", "kip"),
        Q_max: convertUnitValue(firstMoment, "mm^3", "in^3"),
        I: convertUnitValue(inertia, "mm^4", "in^4"),
        b: convertUnitValue(10, "mm", "in"),
        _u: { V: "kip", Q_max: "in^3", I: "in^4", b: "in", q_flow: "lb_f/in", tau_max: "ksi" }
    };
    const shearFlowUS = evaluateTopicRelation(beam, "eq_stress_beam_shear_flow", stateUS);
    const shearStressUS = evaluateTopicRelation(beam, "eq_stress_beam_tau_vqib", stateUS);
    const shearStressFromFlowUS = evaluateTopicRelation(beam, "eq_stress_beam_tau_flow", {
        ...stateUS,
        q_flow: shearFlowUS
    });
    close(convertUnitValue(shearFlowUS, "lb_f/in", "N/mm"), shearFlowSI, "same T-section shear flow in SI and US");
    close(convertUnitValue(shearStressUS, "ksi", "MPa"), shearStressSI, "same T-section web shear stress in SI and US");
    close(shearStressFromFlowUS, shearStressUS, "US q/b and VQ/(Ib) must agree at the same web location");
});
test("Hibbeler Example 10.4 composite rectangle with circular void", async () => {
    const beam = await loadTopic("stress_beam_bending_shear");
    // Hibbeler, Engineering Mechanics: Statics, 12th ed., Example 10.4 / Fig. 10-8.
    // A 100 x 150 mm rectangle contains a centered circular hole of radius 25 mm.
    // Evaluate the composite second moment about the bottom x-axis. The source
    // extract and independent recomputation are recorded in issue #410 comment
    // 7578063163. The hole contribution is subtracted, not added as material.
    const width = 100;
    const height = 150;
    const radius = 25;
    const offset = height / 2;
    const rectangle = {
        A: width * height,
        I: width * height ** 3 / 12,
        d_y: offset,
        _u: { A: "mm^2", I: "mm^4", d_y: "mm", I_off: "mm^4" }
    };
    const circularVoid = {
        A: Math.PI * radius ** 2,
        I: Math.PI * radius ** 4 / 4,
        d_y: offset,
        _u: { A: "mm^2", I: "mm^4", d_y: "mm", I_off: "mm^4" }
    };
    const rectangleAboutBottom = evaluateTopicRelation(beam, "eq_stress_beam_parallel_axis", rectangle);
    const voidAboutBottom = evaluateTopicRelation(beam, "eq_stress_beam_parallel_axis", circularVoid);
    const compositeAboutBottom = rectangleAboutBottom - voidAboutBottom;
    close(rectangleAboutBottom, 112500000, "rectangle second moment about bottom axis");
    close(voidAboutBottom, 11351457.830353746, "circular-hole second moment about bottom axis");
    close(compositeAboutBottom, 101148542.16964625, "net composite second moment after subtracting the void");
    // Hibbeler reports the composite result rounded to approximately 101 x 10^6 mm^4.
    assert.ok(Math.abs(compositeAboutBottom - 101000000) / 101000000 < 0.002, "independent recomputation must agree with the source's rounded composite result");
    // Project the identical rectangle and void to US units through the registry.
    const rectangleUS = {
        A: convertUnitValue(rectangle.A, "mm^2", "in^2"),
        I: convertUnitValue(rectangle.I, "mm^4", "in^4"),
        d_y: convertUnitValue(rectangle.d_y, "mm", "in"),
        _u: { A: "in^2", I: "in^4", d_y: "in", I_off: "in^4" }
    };
    const circularVoidUS = {
        A: convertUnitValue(circularVoid.A, "mm^2", "in^2"),
        I: convertUnitValue(circularVoid.I, "mm^4", "in^4"),
        d_y: convertUnitValue(circularVoid.d_y, "mm", "in"),
        _u: { A: "in^2", I: "in^4", d_y: "in", I_off: "in^4" }
    };
    const rectangleAboutBottomUS = evaluateTopicRelation(beam, "eq_stress_beam_parallel_axis", rectangleUS);
    const voidAboutBottomUS = evaluateTopicRelation(beam, "eq_stress_beam_parallel_axis", circularVoidUS);
    const compositeAboutBottomUS = rectangleAboutBottomUS - voidAboutBottomUS;
    close(convertUnitValue(rectangleAboutBottomUS, "in^4", "mm^4"), rectangleAboutBottom, "same rectangle parallel-axis result in SI and US");
    close(convertUnitValue(voidAboutBottomUS, "in^4", "mm^4"), voidAboutBottom, "same circular-void parallel-axis result in SI and US");
    close(convertUnitValue(compositeAboutBottomUS, "in^4", "mm^4"), compositeAboutBottom, "same net composite section in SI and US");
});
test("independently derived C-channel web shear-flow fixture preserves local web width and SI/US shear-flow parity", async () => {
    const beam = await loadTopic("stress_beam_bending_shear");
    // NCEES FE Reference Handbook, "Stresses in Beams": q = VQ/I and
    // tau = VQ/(I b). This is an independently derived C-channel geometry
    // fixture using the handbook equations, not a published worked example.
    // Geometry: 10 x 80 mm web between 50 x 10 mm top and bottom flanges.
    const webWidth = 10;
    const webHeight = 80;
    const flangeWidth = 50;
    const flangeThickness = 10;
    const flangeArea = flangeWidth * flangeThickness;
    const upperWebArea = webWidth * (webHeight / 2);
    const flangeCentroidOffset = webHeight / 2 + flangeThickness / 2;
    const upperWebCentroidOffset = webHeight / 4;
    const inertiaWeb = webWidth * webHeight ** 3 / 12;
    const inertiaFlanges = 2 * (flangeWidth * flangeThickness ** 3 / 12 +
        flangeArea * flangeCentroidOffset ** 2);
    const inertia = inertiaWeb + inertiaFlanges;
    const firstMoment = flangeArea * flangeCentroidOffset +
        upperWebArea * upperWebCentroidOffset;
    const grossArea = webWidth * webHeight + 2 * flangeArea;
    close(inertia, 2460000, "C-channel centroidal second moment");
    close(firstMoment, 30500, "C-channel first moment above neutral axis");
    close(grossArea, 1800, "C-channel gross area");
    const stateSI = {
        V: 5,
        Q_max: firstMoment,
        I: inertia,
        b: webWidth,
        A: grossArea,
        _u: {
            V: "kN", Q_max: "mm^3", I: "mm^4", b: "mm",
            A: "mm^2", q_flow: "N/mm", tau_max: "MPa", tau_avg: "MPa"
        }
    };
    const qSI = evaluateTopicRelation(beam, "eq_stress_beam_shear_flow", stateSI);
    const tauSI = evaluateTopicRelation(beam, "eq_stress_beam_tau_vqib", stateSI);
    const tauFromFlowSI = evaluateTopicRelation(beam, "eq_stress_beam_tau_flow", {
        ...stateSI,
        q_flow: qSI
    });
    const averageSI = evaluateTopicRelation(beam, "eq_stress_beam_tau_avg", stateSI);
    close(qSI, 61.99186991869918, "C-channel neutral-axis shear flow");
    close(tauSI, 6.199186991869918, "C-channel web shear stress at neutral axis");
    close(tauFromFlowSI, tauSI, "C-channel q/b and VQ/(Ib) equivalence");
    close(averageSI, 2.7777777777777777, "C-channel gross-area average shear");
    assert.ok(tauSI > averageSI, "local web shear at the neutral axis must exceed gross-area average shear in this case");
    const stateUS = {
        V: convertUnitValue(5, "kN", "kip"),
        Q_max: convertUnitValue(firstMoment, "mm^3", "in^3"),
        I: convertUnitValue(inertia, "mm^4", "in^4"),
        b: convertUnitValue(webWidth, "mm", "in"),
        A: convertUnitValue(grossArea, "mm^2", "in^2"),
        _u: {
            V: "kip", Q_max: "in^3", I: "in^4", b: "in",
            A: "in^2", q_flow: "lb_f/in", tau_max: "ksi", tau_avg: "ksi"
        }
    };
    const qUS = evaluateTopicRelation(beam, "eq_stress_beam_shear_flow", stateUS);
    const tauUS = evaluateTopicRelation(beam, "eq_stress_beam_tau_vqib", stateUS);
    const averageUS = evaluateTopicRelation(beam, "eq_stress_beam_tau_avg", stateUS);
    close(convertUnitValue(qUS, "lb_f/in", "N/mm"), qSI, "C-channel shear-flow SI/US equivalence");
    close(convertUnitValue(tauUS, "ksi", "MPa"), tauSI, "C-channel local web shear SI/US equivalence");
    close(convertUnitValue(averageUS, "ksi", "MPa"), averageSI, "C-channel average shear SI/US equivalence");
});
test("independently derived I-section web shear-flow fixture preserves symmetric flange/web geometry and local web width", async () => {
    const beam = await loadTopic("stress_beam_bending_shear");
    // NCEES FE Reference Handbook, "Stresses in Beams": q = VQ/I and
    // tau = VQ/(I b). This is an independently derived I-section geometry
    // fixture using the handbook equations, not a published worked example.
    // Geometry: 10 x 100 mm web between 80 x 10 mm top/bottom flanges.
    const webWidth = 10;
    const webHeight = 100;
    const flangeWidth = 80;
    const flangeThickness = 10;
    const flangeArea = flangeWidth * flangeThickness;
    const upperWebArea = webWidth * (webHeight / 2);
    const flangeCentroidOffset = webHeight / 2 + flangeThickness / 2;
    const upperWebCentroidOffset = webHeight / 4;
    const inertiaWeb = webWidth * webHeight ** 3 / 12;
    const inertiaFlanges = 2 * (flangeWidth * flangeThickness ** 3 / 12 +
        flangeArea * flangeCentroidOffset ** 2);
    const inertia = inertiaWeb + inertiaFlanges;
    const firstMoment = flangeArea * flangeCentroidOffset +
        upperWebArea * upperWebCentroidOffset;
    const grossArea = webWidth * webHeight + 2 * flangeArea;
    close(inertia, 5686666.666666667, "I-section centroidal second moment");
    close(firstMoment, 56500, "I-section first moment above neutral axis");
    close(grossArea, 2600, "I-section gross area");
    const stateSI = {
        V: 10,
        Q_max: firstMoment,
        I: inertia,
        b: webWidth,
        A: grossArea,
        _u: {
            V: "kN", Q_max: "mm^3", I: "mm^4", b: "mm",
            A: "mm^2", q_flow: "N/mm", tau_max: "MPa", tau_avg: "MPa"
        }
    };
    const qSI = evaluateTopicRelation(beam, "eq_stress_beam_shear_flow", stateSI);
    const tauSI = evaluateTopicRelation(beam, "eq_stress_beam_tau_vqib", stateSI);
    const tauFromFlowSI = evaluateTopicRelation(beam, "eq_stress_beam_tau_flow", {
        ...stateSI,
        q_flow: qSI
    });
    const averageSI = evaluateTopicRelation(beam, "eq_stress_beam_tau_avg", stateSI);
    close(qSI, 99.35521688159439, "I-section neutral-axis shear flow");
    close(tauSI, 9.935521688159439, "I-section web shear stress at neutral axis");
    close(tauFromFlowSI, tauSI, "I-section q/b and VQ/(Ib) equivalence");
    close(averageSI, 3.8461538461538463, "I-section gross-area average shear");
    assert.ok(tauSI > averageSI, "local web shear at the neutral axis must exceed gross-area average shear in this case");
    const stateUS = {
        V: convertUnitValue(10, "kN", "kip"),
        Q_max: convertUnitValue(firstMoment, "mm^3", "in^3"),
        I: convertUnitValue(inertia, "mm^4", "in^4"),
        b: convertUnitValue(webWidth, "mm", "in"),
        A: convertUnitValue(grossArea, "mm^2", "in^2"),
        _u: {
            V: "kip", Q_max: "in^3", I: "in^4", b: "in",
            A: "in^2", q_flow: "lb_f/in", tau_max: "ksi", tau_avg: "ksi"
        }
    };
    const qUS = evaluateTopicRelation(beam, "eq_stress_beam_shear_flow", stateUS);
    const tauUS = evaluateTopicRelation(beam, "eq_stress_beam_tau_vqib", stateUS);
    const averageUS = evaluateTopicRelation(beam, "eq_stress_beam_tau_avg", stateUS);
    close(convertUnitValue(qUS, "lb_f/in", "N/mm"), qSI, "I-section shear-flow SI/US equivalence");
    close(convertUnitValue(tauUS, "ksi", "MPa"), tauSI, "I-section local web shear SI/US equivalence");
    close(convertUnitValue(averageUS, "ksi", "MPa"), averageSI, "I-section average shear SI/US equivalence");
});
test("Straight bevel gear equations reproduce an independent fixed right-angle design oracle", async () => {
    const topic = await loadTopic("bevel_gears");
    const state = {
        sys: "SI",
        T_1: 20, T_2: 60, m: 3, Sigma: 90, phi: 20, M_t: 100,
        _u: {
            T_1: "teeth", T_2: "teeth", m: "mm", Sigma: "deg", phi: "deg",
            M_t: "N*m", delta1: "deg", delta2: "deg",
            D_P1: "mm", D_P2: "mm", R: "mm", b: "mm",
            D_m1: "m", D_m2: "m", W_t: "N", W_r: "N", W_a: "N"
        }
    };
    const evaluate = (id, target) => {
        const relation = topic.equations.find(item => item.id === id);
        assert.ok(relation, "missing bevel relation " + id);
        const rhs = relation.baseFormula.slice(relation.baseFormula.indexOf("=") + 1).trim();
        const result = evaluatePhysicalAST(parseMathAST(rhs), state, target, topic.varsDb, relation.requiredUnits);
        assert.ok(Number.isFinite(result.value), id + " must evaluate finitely");
        state[target] = result.value;
        return result.value;
    };
    close(evaluate("eq_bevel_pitch_angle_1", "delta1"), 18.43494882292201, "independent pinion cone angle");
    close(evaluate("eq_bevel_pitch_angle_2", "delta2"), 71.56505117707799, "independent gear cone angle");
    close(evaluate("eq_bevel_pitch_diameter_1", "D_P1"), 60, "independent pinion outer pitch diameter");
    close(evaluate("eq_bevel_pitch_diameter_2", "D_P2"), 180, "independent gear outer pitch diameter");
    close(evaluate("eq_bevel_cone_distance_1", "R"), 94.86832980505137, "independent outer cone distance");
    state.b = Math.min(state.R / 4, 8 * state.m);
    close(state.b, 23.717082451262844, "project conservative face-width bound");
    state._u.D_m1 = "m";
    state._u.D_m2 = "m";
    close(evaluate("eq_bevel_mean_diameter_1", "D_m1"), 0.0525, "independent mean pinion pitch diameter");
    close(evaluate("eq_bevel_mean_diameter_2", "D_m2"), 0.1575, "independent mean gear pitch diameter");
    // Independent torque balance: W_t = 2 M_t / D_m1.
    state.W_t = 2 * state.M_t / state.D_m1;
    close(state.W_t, 3809.5238095238096, "independent tangential tooth load");
    close(evaluate("eq_bevel_tangential_load", "M_t"), 100, "torque reconstructed from tangential load");
    close(evaluate("eq_bevel_radial_load", "W_r"), 1315.399932327158, "independent radial tooth load");
    close(evaluate("eq_bevel_axial_load", "W_a"), 438.46664410905265, "independent axial thrust");
});
test("Straight bevel gear oracle preserves the same physical design in US units", async () => {
    const topic = await loadTopic("bevel_gears");
    const state = {
        sys: "US",
        T_1: 20, T_2: 60,
        P_d: convertUnitValue(1 / 3, "teeth/mm", "teeth/in"),
        Sigma: 90, phi: 20,
        M_t: convertUnitValue(100, "N*m", "lb-in"),
        _u: {
            T_1: "teeth", T_2: "teeth", P_d: "teeth/in",
            Sigma: "deg", phi: "deg", M_t: "lb-in",
            delta1: "deg", delta2: "deg", D_P1: "in", D_P2: "in",
            R: "in", b: "in", D_m1: "in", D_m2: "in",
            W_t: "lb", W_r: "lb", W_a: "lb"
        }
    };
    const evaluate = (id, target) => {
        const relation = topic.equations.find(item => item.id === id);
        assert.ok(relation, "missing bevel relation " + id);
        const active = relation.variants?.US || relation;
        const rhs = active.baseFormula.slice(active.baseFormula.indexOf("=") + 1).trim();
        const result = evaluatePhysicalAST(parseMathAST(rhs), state, target, topic.varsDb, active.requiredUnits || relation.requiredUnits);
        assert.ok(Number.isFinite(result.value), id + " US must evaluate finitely");
        state[target] = result.value;
        return result.value;
    };
    close(evaluate("eq_bevel_pitch_angle_1", "delta1"), 18.43494882292201, "US pinion cone angle");
    close(evaluate("eq_bevel_pitch_angle_2", "delta2"), 71.56505117707799, "US gear cone angle");
    close(convertUnitValue(evaluate("eq_bevel_pitch_diameter_1", "D_P1"), "in", "mm"), 60, "US pinion diameter in SI");
    close(convertUnitValue(evaluate("eq_bevel_pitch_diameter_2", "D_P2"), "in", "mm"), 180, "US gear diameter in SI");
    close(convertUnitValue(evaluate("eq_bevel_cone_distance_1", "R"), "in", "mm"), 94.86832980505137, "US cone distance in SI");
    state.b = Math.min(state.R / 4, convertUnitValue(24, "mm", "in"));
    close(convertUnitValue(state.b, "in", "mm"), 23.717082451262844, "US conservative face-width bound in SI");
    close(convertUnitValue(evaluate("eq_bevel_mean_diameter_1", "D_m1"), "in", "m"), 0.0525, "US mean pinion diameter in SI");
    close(convertUnitValue(evaluate("eq_bevel_mean_diameter_2", "D_m2"), "in", "m"), 0.1575, "US mean gear diameter in SI");
    state.W_t = 2 * state.M_t / state.D_m1;
    close(convertUnitValue(state.W_t, "lb", "N"), 3809.5238095238096, "US tangential load in SI");
    close(convertUnitValue(evaluate("eq_bevel_tangential_load", "M_t"), "lb-in", "N*m"), 100, "US torque reconstruction in SI");
    close(convertUnitValue(evaluate("eq_bevel_radial_load", "W_r"), "lb", "N"), 1315.399932327158, "US radial load in SI");
    close(convertUnitValue(evaluate("eq_bevel_axial_load", "W_a"), "lb", "N"), 438.46664410905265, "US axial thrust in SI");
});
test("Lewis factor interpolation preserves finite-source and rack-limit boundaries", () => {
    // Interpolation is explicit between finite source rows; the rack row is
    // separate and must not be smoothed into the final finite-tooth entry.
    close(lookupLewisFormFactor(14.5, 21), 0.2875, "14.5° midpoint interpolation 20–22");
    close(lookupLewisFormFactor(20, 21), 0.325, "20° midpoint interpolation 20–22");
    close(lookupLewisFormFactor(14.5, 300), 0.382, "14.5° finite 300-tooth source row");
    close(lookupLewisFormFactor(20, 300), 0.471, "20° finite 300-tooth source row");
    close(lookupLewisFormFactor(14.5, 300.001), 0.390, "14.5° separate rack-limit row");
    close(lookupLewisFormFactor(20, 300.001), 0.484, "20° separate rack-limit row");
    assert.throws(() => lookupLewisFormFactor(25, 20), RangeError);
    assert.throws(() => lookupLewisFormFactor(20, 15), RangeError);
    assert.throws(() => minimumFullDepthPinionTeeth(0), RangeError);
    assert.throws(() => minimumFullDepthPinionTeeth(90), RangeError);
});
test("Shigley preloaded-joint relations preserve the before-separation and proof-load boundaries", async () => {
    const topic = await loadTopic("threaded_bolted_joints_preload");
    // Shigley, Mechanical Engineering Design, 10th ed., Ch. 8 §8-4:
    // C = kb/(kb+km), Fb = Fi + CP, Fm = Fi - (1-C)P.
    // This deliberately synthetic one-bolt fixture isolates the boundary
    // algebra; it does not assert a bolt grade, thread size, or universal preload.
    const state = {
        ...topic.createSystem({ sys: "SI" }),
        k_b: 200000,
        k_m: 800000,
        C: 0.2,
        F_i: 9000,
        P: 0,
        A_t: 100,
        S_p: 100,
        F_p: 10000
    };
    const separationLoad = state.F_i / (1 - state.C);
    const proofLoad = (state.F_p - state.F_i) / state.C;
    close(evaluateTopicRelation(topic, "eq_thread_joint_stiffness_constant", state), 0.2, "Shigley joint stiffness constant");
    close(evaluateTopicRelation(topic, "eq_thread_joint_separation_load", state), separationLoad, "Shigley separation load");
    assert.ok(proofLoad < separationLoad, "the synthetic proof-load boundary is reached before joint separation");
    state.P = proofLoad;
    state.F_b = state.F_i + state.C * state.P;
    close(evaluateTopicRelation(topic, "eq_thread_joint_bolt_load", state), state.F_p, "bolt load at proof boundary");
    close(evaluateTopicRelation(topic, "eq_thread_joint_proof_factor", state), 1, "factor against proof load at boundary");
    assert.ok(state.F_i - (1 - state.C) * state.P > 0, "member clamp remains positive at the selected proof boundary");
    state.P = proofLoad + 1;
    state.F_b = state.F_i + state.C * state.P;
    assert.ok(evaluateTopicRelation(topic, "eq_thread_joint_proof_factor", state) < 1, "proof factor falls below one immediately beyond the proof boundary");
    state.P = separationLoad;
    state.F_m = state.F_i - (1 - state.C) * state.P;
    close(evaluateTopicRelation(topic, "eq_thread_joint_member_clamp", state), 0, "member clamp at separation");
    state.P = separationLoad + 1;
    state.F_m = state.F_i - (1 - state.C) * state.P;
    assert.ok(evaluateTopicRelation(topic, "eq_thread_joint_member_clamp", state) < 0, "negative clamp marks the algebraic post-separation region outside the model's pre-separation validity");
});
test("Shigley square-thread self-locking margin changes sign at mu = tan(lambda)", async () => {
    const topic = await loadTopic("threaded_power_screws_square");
    // Shigley, Mechanical Engineering Design, 10th ed., §8-2, Eqs. 8-1–8-4.
    // Collar friction is intentionally excluded; mu is a synthetic scenario input.
    assert.equal(Object.hasOwn(topic.varsDb, "mu_collar"), false);
    assert.equal(Object.hasOwn(topic.varsDb, "T_collar"), false);
    const state = { ...topic.createSystem({ sys: "SI" }) };
    const d_m = 20;
    const lead = 4;
    const tangentLeadAngle = lead / (Math.PI * d_m);
    const lambdaRad = Math.atan(tangentLeadAngle);
    const lambdaDeg = lambdaRad * 180 / Math.PI;
    state.d_o = 22;
    state.p = 4;
    state.d_m = d_m;
    state.n_starts = 1;
    state.lead = lead;
    state.lambda = lambdaDeg;
    state.mu = tangentLeadAngle + 0.01;
    assert.ok(evaluateTopicRelation(topic, "eq_thread_power_locking_margin", state) > 0, "friction above tan(lambda) is self-locking");
    state.mu = tangentLeadAngle;
    close(evaluateTopicRelation(topic, "eq_thread_power_locking_margin", state), 0, "self-locking boundary");
    state.mu = tangentLeadAngle - 0.01;
    assert.ok(evaluateTopicRelation(topic, "eq_thread_power_locking_margin", state) < 0, "friction below tan(lambda) is overhauling");
});
test("Shigley round-wire helical spring oracle covers Wahl factors, stress, deflection, rate, energy, and end lengths", async () => {
    const topic = await loadTopic("springs_helical_coil");
    // Budynas & Nisbett, Shigley's Mechanical Engineering Design, 10th ed. (2015),
    // Ch. 10 §§10-1–10-4, printed pp. 510–513, Eqs. (10-1)–(10-9), Table 10-1.
    // C = D/d; preferred C range 4–12; Wahl/Bergsträsser factors correct
    // direct shear and curvature; Eq. (10-8) includes a small direct-shear
    // deflection term and Eq. (10-9) is the close-coiled approximation.
    // The fixture uses squared-and-ground ends (two inactive end coils).
    const makeState = (sys) => {
        const si = sys === "SI";
        const d_w = si ? 10 : convertUnitValue(10, "mm", "in");
        const D_m = si ? 80 : convertUnitValue(80, "mm", "in");
        const G = si ? 80 : convertUnitValue(80, "GPa", "psi");
        const F = si ? 500 : convertUnitValue(500, "N", "lb");
        const p = si ? 25 : convertUnitValue(25, "mm", "in");
        const F_1 = si ? 300 : convertUnitValue(300, "N", "lb");
        const F_2 = si ? 600 : convertUnitValue(600, "N", "lb");
        const delta_1 = si ? 15.36 : convertUnitValue(15.36, "mm", "in");
        const delta_2 = si ? 30.72 : convertUnitValue(30.72, "mm", "in");
        const dF = F_2 - F_1;
        const ddelta = delta_2 - delta_1;
        return {
            d_w, D_m, G, F, p, C: D_m / d_w, n_e: 10, n_dead: 2, k_end: 2,
            F_1, F_2, dF, delta_1, delta_2, ddelta,
            _u: {
                d_w: si ? "mm" : "in", D_m: si ? "mm" : "in",
                G: si ? "GPa" : "psi", F: si ? "N" : "lb",
                p: si ? "mm" : "in", C: "dimless", n_e: "dimless",
                n_dead: "dimless", k_end: "dimless",
                F_1: si ? "N" : "lb", F_2: si ? "N" : "lb",
                dF: si ? "N" : "lb",
                delta_1: si ? "mm" : "in", delta_2: si ? "mm" : "in",
                ddelta: si ? "mm" : "in"
            }
        };
    };
    const expectedBySystem = {};
    for (const sys of ["SI", "US"]) {
        const state = makeState(sys);
        const C = state.D_m / state.d_w;
        const K_w = (4 * C - 1) / (4 * C - 4) + 0.615 / C;
        const K_b = (4 * C + 2) / (4 * C - 3);
        const K_s = 1 + 1 / (2 * C);
        const K_c = K_b / K_s;
        const G_base = sys === "SI" ? convertUnitValue(state.G, "GPa", "MPa") : state.G;
        state.K_w = K_w;
        state.K_b = K_b;
        state.K_s = K_s;
        state._u.K_w = "dimless";
        state._u.K_b = "dimless";
        state._u.K_s = "dimless";
        const deltaApprox = 8 * state.F * state.D_m ** 3 * state.n_e /
            (G_base * state.d_w ** 4);
        const deltaWithDirectShear = deltaApprox * (1 + 1 / (2 * C ** 2));
        const springRate = state.F / deltaApprox;
        const shearStressWahl = 8 * K_w * state.F * state.D_m /
            (Math.PI * state.d_w ** 3);
        const shearStressBergstrasser = 8 * K_b * state.F * state.D_m /
            (Math.PI * state.d_w ** 3);
        const solidLength = (state.n_e + state.k_end) * state.d_w;
        const freeLength = state.n_e * state.p + state.k_end * state.d_w;
        const wireLengthCloseCoiled = Math.PI * state.D_m * state.n_e;
        const wireLengthHelical = state.n_e * Math.hypot(Math.PI * state.D_m, state.p);
        const energy = sys === "SI" ? 0.5 * state.F * deltaApprox / 1000 : 0.5 * state.F * deltaApprox;
        assert.ok(C >= 4 && C <= 12, sys + " spring index is within Shigley's preferred range");
        close(K_w, (4 * C - 1) / (4 * C - 4) + 0.615 / C, sys + " Wahl factor");
        close(K_b, (4 * C + 2) / (4 * C - 3), sys + " Bergstrasser factor");
        close(K_s, 1 + 1 / (2 * C), sys + " direct-shear factor");
        close(K_c, K_b / K_s, sys + " curvature correction");
        assert.ok(Math.abs(shearStressWahl - shearStressBergstrasser) / shearStressBergstrasser < 0.02, sys + " Wahl and Bergstrasser stress corrections remain close but distinct");
        assert.ok(Math.abs(wireLengthHelical - wireLengthCloseCoiled) / wireLengthHelical < 0.01, sys + " close-coiled wire-length approximation error is bounded for this low-pitch fixture");
        close(evaluateTopicRelation(topic, "eq_spring_index", state), C, sys + " compiled spring index");
        close(evaluateTopicRelation(topic, "eq_spring_wahl_factor", state), K_w, sys + " compiled Wahl factor");
        close(evaluateTopicRelation(topic, "eq_spring_bergstrasser", state), K_b, sys + " compiled Bergstrasser factor");
        close(evaluateTopicRelation(topic, "eq_spring_direct_shear", state), K_s, sys + " compiled direct-shear factor");
        close(evaluateTopicRelation(topic, "eq_spring_curvature_factor", state), K_w / K_s, sys + " compiled Wahl-based curvature factor");
        close(evaluateTopicRelation(topic, "eq_spring_stress_dm", state), sys === "SI" ? shearStressWahl : convertUnitValue(shearStressWahl, "psi", "MPa"), sys + " compiled corrected shear stress in canonical MPa");
        close(evaluateTopicRelation(topic, "eq_spring_deflection_dm", state), sys === "SI" ? deltaApprox : convertUnitValue(deltaApprox, "in", "mm"), sys + " compiled close-coiled deflection in canonical mm");
        close(evaluateTopicRelation(topic, "eq_spring_rate_increment", state), sys === "SI" ? state.dF / state.ddelta : convertUnitValue(state.dF / state.ddelta, "lb/in", "N/mm"), sys + " incremental spring rate in canonical N/mm");
        close(evaluateTopicRelation(topic, "eq_spring_solid_length", state), sys === "SI" ? solidLength : convertUnitValue(solidLength, "in", "mm"), sys + " squared-and-ground solid length in canonical mm");
        close(evaluateTopicRelation(topic, "eq_spring_free_length_pitch", state), sys === "SI" ? freeLength : convertUnitValue(freeLength, "in", "mm"), sys + " free length from pitch in canonical mm");
        close(state.dF / state.ddelta, springRate, sys + " multi-load rate consistency");
        close(energy, sys === "SI" ? 0.5 * state.F * deltaApprox / 1000 : 0.5 * state.F * deltaApprox, sys + " elastic strain energy");
        assert.ok(Math.abs(deltaWithDirectShear - deltaApprox) / deltaApprox < 0.01, sys + " source Eq. (10-8) direct-shear correction is small but explicitly omitted by the simplified topic relation");
        expectedBySystem[sys] = {
            C, K_w, K_b, K_s, K_c, shearStressWahl,
            deltaApprox, springRate, solidLength, freeLength, wireLengthCloseCoiled, energy
        };
    }
    const si = expectedBySystem.SI;
    const us = expectedBySystem.US;
    close(convertUnitValue(us.shearStressWahl, "psi", "MPa"), si.shearStressWahl, "same-state SI/US Wahl-corrected shear stress");
    close(convertUnitValue(us.deltaApprox, "in", "mm"), si.deltaApprox, "same-state SI/US deflection");
    close(convertUnitValue(us.springRate, "lb/in", "N/mm"), si.springRate, "same-state SI/US spring rate");
    close(convertUnitValue(us.solidLength, "in", "mm"), si.solidLength, "same-state SI/US solid length");
    close(convertUnitValue(us.freeLength, "in", "mm"), si.freeLength, "same-state SI/US free length");
    close(convertUnitValue(us.energy, "in-lb", "J"), si.energy, "same-state SI/US elastic energy");
});
test("helical coil spring fixture declares the close-coiled, static round-wire scope instead of implying omitted design checks", async () => {
    const topic = await loadTopic("springs_helical_coil");
    assert.equal(topic.noun, "helical coil spring (round wire)");
    assert.ok(topic.solverRelations.some(relation => relation.id === "eq_spring_wire_length"));
    assert.ok(topic.solverRelations.some(relation => relation.id === "eq_spring_wahl_factor"));
    assert.ok(topic.solverRelations.some(relation => relation.id === "eq_spring_deflection_dm"));
    for (const omitted of ["buckling_load", "critical_frequency", "fatigue_safety_factor", "coil_clash_margin"]) {
        assert.equal(Object.hasOwn(topic.varsDb, omitted), false, omitted + " is outside the current static close-coiled teaching model");
    }
});

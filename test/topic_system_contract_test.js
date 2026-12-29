import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "../src/topics/index.js";
import { convertUnitValue } from "../src/cas/units/index.js";
import { withSeededRandom } from "./matrix_helpers.js";
// Keep pressure-vessel SI/US equivalence covered alongside the existing system contract.
const TOPIC_IDS = [
    "hvac_air_properties",
    "hvac_pure_outside_air",
    "hvac_mixed_air",
    "hvac_bypass_air",
    "powerplant_design_diesel_cycle",
    "powerplant_design_diesel_engine",
    "powerplant_design_diesel_heat_balance",
    "engineering_economics_cash_flow_equivalence",
    "mathematics_measurement_uncertainty",
    "manufacturing_machining_parameters",
    "powerplant_design_piping_hydraulics"
];
test("SI-first topic generators project the same ground truth into SI and US", async () => {
    for (const topicId of TOPIC_IDS) {
        const topic = await loadTopic(topicId);
        assert.ok(topic, `Missing topic ${topicId}`);
        const si = withSeededRandom(1847, () => topic.createSystem({ sys: "SI" }));
        const us = withSeededRandom(1847, () => topic.createSystem({ sys: "US" }));
        assert.equal(si.sys, "SI", `${topicId} must identify SI output`);
        assert.equal(us.sys, "US", `${topicId} must identify US output`);
        for (const [key, meta] of Object.entries(topic.varsDb)) {
            if (meta.isAbstract || typeof si[key] !== "number" || typeof us[key] !== "number")
                continue;
            const siUnit = si._u?.[key] || meta.unit;
            const usUnit = us._u?.[key] || meta.unit;
            assert.ok(siUnit && usUnit, `${topicId}.${key} must expose both system units`);
            const usConvertedToSi = usUnit === siUnit
                ? us[key]
                : convertUnitValue(us[key], usUnit, siUnit, meta.dimension);
            const tolerance = Math.max(1e-9, Math.abs(si[key]) * 1e-9);
            assert.ok(Math.abs(usConvertedToSi - si[key]) <= tolerance, `${topicId}.${key} differs across systems: SI=${si[key]} ${siUnit}, US=${us[key]} ${usUnit}`);
        }
    }
});
function close(actual, expected, label) {
    const tolerance = Math.max(1e-8, Math.abs(expected) * 1e-8);
    assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
}
function inUnit(system, key, unit) {
    return convertUnitValue(system[key], system._u[key], unit);
}
function verifyCylinder(system) {
    const D_i = inUnit(system, "D_i", "mm");
    const t = inUnit(system, "t", "mm");
    const c_a = inUnit(system, "c_a", "mm");
    const L = inUnit(system, "L", "mm");
    const p_i = inUnit(system, "p_i", "MPa");
    const E = convertUnitValue(inUnit(system, "E", "GPa"), "GPa", "MPa");
    const S_y = inUnit(system, "S_y", "MPa");
    const nu = inUnit(system, "nu", "dimless");
    const r_i = D_i / 2;
    const r_o = r_i + t;
    const D_o = 2 * r_o;
    const D_m = (D_i + D_o) / 2;
    const t_nom = t + c_a;
    const sigma_h = p_i * r_i / t;
    const sigma_L = p_i * r_i / (2 * t);
    const tau_max_in = (sigma_h - sigma_L) / 2;
    const tau_max = sigma_h / 2;
    const F_L = convertUnitValue(p_i * Math.PI * r_i ** 2, "N", "kN");
    const delta_D = D_i * (sigma_h - nu * sigma_L) / E;
    const delta_L = L * (sigma_L - nu * sigma_h) / E;
    const n_s = S_y / sigma_h;
    const sigma_allow = S_y / n_s;
    close(inUnit(system, "r_i", "mm"), r_i, "cylinder inner radius");
    close(inUnit(system, "r_o", "mm"), r_o, "cylinder outer radius");
    close(inUnit(system, "D_o", "mm"), D_o, "cylinder outer diameter");
    close(inUnit(system, "D_m", "mm"), D_m, "cylinder mean diameter");
    close(inUnit(system, "t_nom", "mm"), t_nom, "cylinder nominal thickness");
    close(inUnit(system, "sigma_h", "MPa"), sigma_h, "cylinder hoop stress");
    close(inUnit(system, "sigma_L", "MPa"), sigma_L, "cylinder longitudinal stress");
    close(inUnit(system, "tau_max_in", "MPa"), tau_max_in, "cylinder in-plane maximum shear");
    close(inUnit(system, "tau_max", "MPa"), tau_max, "cylinder maximum shear");
    close(inUnit(system, "F_L", "kN"), F_L, "cylinder longitudinal force");
    close(inUnit(system, "delta_D", "mm"), delta_D, "cylinder diameter change");
    close(inUnit(system, "delta_L", "mm"), delta_L, "cylinder longitudinal change");
    close(inUnit(system, "n_s", "dimless"), n_s, "cylinder safety factor");
    close(inUnit(system, "sigma_allow", "MPa"), sigma_allow, "cylinder allowable stress");
}
function verifySphere(system) {
    const D_i = inUnit(system, "D_i", "mm");
    const t = inUnit(system, "t", "mm");
    const c_a = inUnit(system, "c_a", "mm");
    const p_i = inUnit(system, "p_i", "MPa");
    const E = convertUnitValue(inUnit(system, "E", "GPa"), "GPa", "MPa");
    const S_y = inUnit(system, "S_y", "MPa");
    const nu = inUnit(system, "nu", "dimless");
    const r_i = D_i / 2;
    const r_o = r_i + t;
    const D_o = 2 * r_o;
    const D_m = (D_i + D_o) / 2;
    const t_nom = t + c_a;
    const sigma_s = p_i * r_i / (2 * t);
    const tau_max = sigma_s / 2;
    const F_sep = convertUnitValue(p_i * Math.PI * r_i ** 2, "N", "kN");
    const delta_D = D_i * sigma_s * (1 - nu) / E;
    const n_s = S_y / sigma_s;
    const sigma_allow = S_y / n_s;
    close(inUnit(system, "r_i", "mm"), r_i, "sphere inner radius");
    close(inUnit(system, "r_o", "mm"), r_o, "sphere outer radius");
    close(inUnit(system, "D_o", "mm"), D_o, "sphere outer diameter");
    close(inUnit(system, "D_m", "mm"), D_m, "sphere mean diameter");
    close(inUnit(system, "t_nom", "mm"), t_nom, "sphere nominal thickness");
    close(inUnit(system, "sigma_s", "MPa"), sigma_s, "sphere membrane stress");
    close(inUnit(system, "tau_max", "MPa"), tau_max, "sphere maximum shear");
    close(inUnit(system, "F_sep", "kN"), F_sep, "sphere separation force");
    close(inUnit(system, "delta_D", "mm"), delta_D, "sphere diameter change");
    close(inUnit(system, "n_s", "dimless"), n_s, "sphere safety factor");
    close(inUnit(system, "sigma_allow", "MPa"), sigma_allow, "sphere allowable stress");
}
test("thin-walled cylinder preserves independent SI and US source inputs", async () => {
    const topic = await loadTopic("pv_thin_walled_cylinders");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    close(si.D_i, 2000, "SI cylinder source diameter");
    close(us.D_i, 72, "US cylinder source diameter");
    close(si.p_i, 1.8, "SI cylinder source pressure");
    close(us.p_i, 300, "US cylinder source pressure");
    close(si.E, 200, "SI cylinder source modulus");
    close(us.E, 29000, "US cylinder source modulus");
    close(si.S_y, 260, "SI cylinder source yield strength");
    close(us.S_y, 38, "US cylinder source yield strength");
    verifyCylinder(si);
    verifyCylinder(us);
});
test("thin-walled sphere preserves independent SI and US source inputs", async () => {
    const topic = await loadTopic("pv_thin_walled_spheres");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    close(si.D_i, 1200, "SI sphere source diameter");
    close(us.D_i, 48, "US sphere source diameter");
    close(si.p_i, 3, "SI sphere source pressure");
    close(us.p_i, 500, "US sphere source pressure");
    close(si.E, 200, "SI sphere source modulus");
    close(us.E, 29000, "US sphere source modulus");
    close(si.S_y, 260, "SI sphere source yield strength");
    close(us.S_y, 38, "US sphere source yield strength");
    verifySphere(si);
    verifySphere(us);
});
test("ASME shafting scenario inputs normalize to SI and project with consistent US units", async () => {
    const topic = await loadTopic("shafting_asme_design");
    assert.ok(topic, "Missing ASME shafting topic");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    assert.equal(si.sys, "SI");
    assert.equal(us.sys, "US");
    for (const [key, meta] of Object.entries(topic.varsDb)) {
        assert.equal(si._u[key], meta.unit, `SI unit mismatch for ${key}`);
        assert.ok(us._u[key], `Missing US unit for ${key}`);
    }
    const expectedUSUnits = {
        P: "hp", T: "lb_f-in", M_h: "lb_f-in", M_v: "lb_f-in", M: "lb_f-in",
        S_y: "psi", S_ut: "psi", S_sy_lim: "psi", S_s0: "psi", S_s: "psi",
        M_f: "lb_f-in", T_f: "lb_f-in", T_e: "lb_f-in", M_e: "lb_f-in",
        Z_p: "in^3", d: "in", d_o: "in", d_i: "in",
        tau_nom: "psi", sigma_nom: "psi"
    };
    for (const [key, unit] of Object.entries(expectedUSUnits)) {
        assert.equal(us._u[key], unit, `US unit mismatch for ${key}`);
    }
    const close = (actual, expected, label) => {
        const tolerance = Math.max(1e-9, Math.abs(expected) * 1e-9);
        assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
    };
    close(convertUnitValue(us.S_ut, "psi", "MPa"), convertUnitValue(91000, "psi", "MPa"), "US ultimate strength input");
    close(convertUnitValue(us.S_y, "psi", "MPa"), convertUnitValue(77000, "psi", "MPa"), "US yield strength input");
    close(convertUnitValue(us.T, "lb_f-in", "N-m"), convertUnitValue(6500, "lb_f-in", "N-m"), "US torque input");
    const z_p_mm3 = convertUnitValue(us.Z_p, "in^3", "mm^3");
    const t_e_nm = convertUnitValue(us.T_e, "lb_f-in", "N-m");
    const s_s_mpa = convertUnitValue(us.S_s, "psi", "MPa");
    close(z_p_mm3, convertUnitValue(t_e_nm / s_s_mpa, "N-m/MPa", "mm^3"), "US projected polar section modulus");
    const tau_psi = convertUnitValue(us.T, "lb_f-in", "N-m");
    const tau_expected = convertUnitValue(tau_psi, "N-m", "N-mm") / z_p_mm3;
    close(convertUnitValue(us.tau_nom, "psi", "MPa"), tau_expected, "US projected nominal shear stress");
});
test("shaft fatigue scenario inputs normalize to SI and project with consistent US units", async () => {
    const topic = await loadTopic("shafting_fatigue_design");
    assert.ok(topic, "Missing shaft fatigue topic");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    assert.equal(si.sys, "SI");
    assert.equal(us.sys, "US");
    for (const [key, meta] of Object.entries(topic.varsDb)) {
        assert.equal(si._u[key], meta.unit, `SI unit mismatch for ${key}`);
        assert.ok(us._u[key], `Missing US unit for ${key}`);
    }
    const expectedUSUnits = {
        D_maj: "in", d: "in", r_f: "in",
        S_ut: "psi", S_y: "psi", S_ep: "psi", S_e: "psi",
        M_a: "lb_f-in", M_m: "lb_f-in", T_a: "lb_f-in", T_m: "lb_f-in",
        sigma_a: "psi", sigma_m: "psi", tau_a: "psi", tau_m: "psi",
        sigma_vm_a: "psi", sigma_vm_m: "psi",
        A_eq: "lb_f-in", B_eq: "lb_f-in", Z_p: "in^3"
    };
    for (const [key, unit] of Object.entries(expectedUSUnits)) {
        assert.equal(us._u[key], unit, `US unit mismatch for ${key}`);
    }
    const close = (actual, expected, label) => {
        const tolerance = Math.max(1e-9, Math.abs(expected) * 1e-9);
        assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
    };
    close(convertUnitValue(us.S_ut, "psi", "MPa"), convertUnitValue(100000, "psi", "MPa"), "US ultimate strength input");
    close(convertUnitValue(us.S_y, "psi", "MPa"), convertUnitValue(84000, "psi", "MPa"), "US yield strength input");
    close(convertUnitValue(us.M_a, "lb_f-in", "N-m"), convertUnitValue(3200, "lb_f-in", "N-m"), "US alternating moment input");
    const z_p_mm3 = convertUnitValue(us.Z_p, "in^3", "mm^3");
    const a_eq_nm = convertUnitValue(us.A_eq, "lb_f-in", "N-m");
    const b_eq_nm = convertUnitValue(us.B_eq, "lb_f-in", "N-m");
    const s_e_mpa = convertUnitValue(us.S_e, "psi", "MPa");
    const s_ut_mpa = convertUnitValue(us.S_ut, "psi", "MPa");
    close(z_p_mm3, convertUnitValue(2 * (a_eq_nm / s_e_mpa + b_eq_nm / s_ut_mpa), "N-m/MPa", "mm^3"), "US projected polar section modulus");
    const d_mm = convertUnitValue(us.d, "in", "mm");
    close(d_mm, Math.cbrt((16 * z_p_mm3) / Math.PI), "US projected shaft diameter");
});
test("ASME shells and heads normalize US inputs to SI before projection", async () => {
    const topic = await loadTopic("pv_asme_shells_and_heads");
    assert.ok(topic, "Missing ASME shells and heads topic");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    for (const [key, meta] of Object.entries(topic.varsDb)) {
        assert.equal(si._u[key], meta.unit, `SI unit mismatch for ${key}`);
        assert.ok(us._u[key], `Missing US unit for ${key}`);
    }
    const expectedUSUnits = {
        P_des: "psi", S_allow: "psi", D_i: "in", r_i: "in", c_a: "in",
        t_nom: "in", t_cyl_h: "in", t_cyl_L: "in", t_hemi: "in",
        t_ellip: "in", t_tori: "in", L_c: "in", t_cone: "in",
        alpha: "°", t_flat: "in", d_c: "in"
    };
    for (const [key, unit] of Object.entries(expectedUSUnits)) {
        assert.equal(us._u[key], unit, `US unit mismatch for ${key}`);
    }
    const close = (actual, expected, label) => {
        const tolerance = Math.max(1e-9, Math.abs(expected) * 1e-9);
        assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
    };
    const p = convertUnitValue(us.P_des, "psi", "MPa");
    const allowable = convertUnitValue(us.S_allow, "psi", "MPa");
    const ri = convertUnitValue(us.r_i, "in", "mm");
    const di = convertUnitValue(us.D_i, "in", "mm");
    const se = allowable * us.E_w;
    close(p, convertUnitValue(300, "psi", "MPa"), "US design pressure input");
    close(di, convertUnitValue(48, "in", "mm"), "US vessel diameter input");
    close(convertUnitValue(us.t_cyl_h, "in", "mm"), (p * ri) / (se - 0.6 * p), "US hoop thickness projection");
    const alphaRad = convertUnitValue(us.alpha, "°", "rad");
    const cA = convertUnitValue(us.c_a, "in", "mm");
    const tHoop = (p * ri) / (se - 0.6 * p);
    close(convertUnitValue(us.t_cyl_L, "in", "mm"), (p * ri) / (2 * se + 0.4 * p), "UG-27 longitudinal shell thickness");
    close(convertUnitValue(us.t_hemi, "in", "mm"), (p * ri) / (2 * se - 0.2 * p), "UG-32 hemispherical head thickness");
    close(convertUnitValue(us.t_ellip, "in", "mm"), (p * di) / (2 * se - 0.2 * p), "UG-32 2:1 ellipsoidal head thickness");
    close(convertUnitValue(us.t_tori, "in", "mm"), (0.885 * p * di) / (se - 0.1 * p), "UG-32 standard torispherical head thickness");
    close(convertUnitValue(us.t_cone, "in", "mm"), (p * di) / (2 * Math.cos(alphaRad) * (se - 0.6 * p)), "UG-32 conical head thickness");
    close(convertUnitValue(us.t_flat, "in", "mm"), di * Math.sqrt((us.C_fac * p) / se), "UG-34 flat cover thickness");
    close(convertUnitValue(us.t_nom, "in", "mm"), tHoop + cA, "shell nominal thickness with corrosion allowance");
});
test("thick-walled cylinder scenarios match independent Lamé and closed-end displacement oracles", async () => {
    const topic = await loadTopic("pv_thick_walled_cylinders");
    assert.ok(topic, "Missing thick-walled cylinders topic");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    for (const [key, meta] of Object.entries(topic.varsDb)) {
        assert.equal(si._u[key], meta.unit, `SI unit mismatch for ${key}`);
        assert.ok(us._u[key], `Missing US unit for ${key}`);
    }
    const expectedUSUnits = {
        D_i: "in", D_o: "in", r_i: "in", r_o: "in", t: "in",
        p_i: "psi", sigma_t_i: "psi", sigma_t_o: "psi",
        sigma_r_i: "psi", sigma_L: "psi", tau_max_i: "psi",
        E: "ksi", nu: "dimless", u_o: "in", delta_D_o: "in",
        S_y: "ksi", n_s: "dimless", sigma_allow: "ksi"
    };
    for (const [key, unit] of Object.entries(expectedUSUnits)) {
        assert.equal(us._u[key], unit, `US unit mismatch for ${key}`);
    }
    // Independent Shigley 10th ed. §3-16 Lamé oracle (Eqs. 3-49 to 3-51):
    // A = p*a²/(b²-a²), B = p*a²*b²/(b²-a²);
    // hoop = A + B/r², radial signed = A - B/r², closed-end axial = A.
    // Outer displacement is independently evaluated from 3D Hooke's law:
    // u_o = r_o/E * (sigma_theta,o - nu*sigma_z).
    const fixtures = {
        SI: { p: 60, a: 100, b: 200, E: 205000, nu: 0.30, Sy: 450, stressUnit: "MPa", lengthUnit: "mm" },
        US: { p: 10000, a: 4, b: 8, E: 29500000, nu: 0.30, Sy: 65000, stressUnit: "psi", lengthUnit: "in" }
    };
    const close = (actual, expected, label) => {
        const tolerance = Math.max(1e-8, Math.abs(expected) * 1e-8);
        assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
    };
    const inUnit = (system, key, unit) => convertUnitValue(system[key], system._u[key], unit);
    for (const [sys, state] of [["SI", si], ["US", us]]) {
        const fixture = fixtures[sys];
        const a2 = fixture.a ** 2;
        const b2 = fixture.b ** 2;
        const denominator = b2 - a2;
        const lameA = fixture.p * a2 / denominator;
        const lameB = fixture.p * a2 * b2 / denominator;
        const hoopInner = lameA + lameB / a2;
        const hoopOuter = lameA + lameB / b2;
        const radialInnerSigned = lameA - lameB / a2;
        const radialOuterSigned = lameA - lameB / b2;
        const radialInnerMagnitude = fixture.p;
        const longitudinal = lameA;
        const maxShearAtBore = (hoopInner + radialInnerMagnitude) / 2;
        const outerDisplacement = fixture.b / fixture.E * (hoopOuter - fixture.nu * longitudinal);
        const outerDiameterGrowth = 2 * outerDisplacement;
        const rankineFactor = fixture.Sy / hoopInner;
        close(radialInnerSigned, -fixture.p, sys + " inner radial boundary condition");
        close(radialOuterSigned, 0, sys + " zero external-pressure outer radial boundary condition");
        close(inUnit(state, "sigma_t_i", fixture.stressUnit), hoopInner, sys + " inner hoop stress");
        close(inUnit(state, "sigma_t_o", fixture.stressUnit), hoopOuter, sys + " outer hoop stress");
        close(inUnit(state, "sigma_r_i", fixture.stressUnit), radialInnerMagnitude, sys + " positive radial-compression magnitude");
        assert.ok(state.sigma_r_i > 0, sys + " radial compression is stored as a positive magnitude");
        close(inUnit(state, "sigma_L", fixture.stressUnit), longitudinal, sys + " closed-end longitudinal stress");
        close(inUnit(state, "tau_max_i", fixture.stressUnit), maxShearAtBore, sys + " maximum shear from hoop tension and radial compression");
        close(inUnit(state, "u_o", fixture.lengthUnit), outerDisplacement, sys + " outer radial displacement from 3D Hooke law");
        close(inUnit(state, "delta_D_o", fixture.lengthUnit), outerDiameterGrowth, sys + " outer diametral expansion");
        close(inUnit(state, "n_s", "dimless"), rankineFactor, sys + " Rankine maximum-principal-stress yield factor");
        close(inUnit(state, "sigma_allow", fixture.stressUnit), fixture.Sy / rankineFactor, sys + " allowable stress identity");
        // Explicitly preserve the closed-end Lamé identities.
        close(hoopOuter, 2 * longitudinal, sys + " outer hoop / longitudinal relation");
        close(inUnit(state, "sigma_t_o", fixture.stressUnit), 2 * inUnit(state, "sigma_L", fixture.stressUnit), sys + " compiled outer hoop/axial state");
    }
});
test("overhung shaft scenarios normalize to SI before strength, rigidity, and dynamic checks", async () => {
    const topic = await loadTopic("shafting_overhung_design");
    assert.ok(topic, "Missing overhung shaft topic");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    for (const [key, meta] of Object.entries(topic.varsDb)) {
        assert.equal(si._u[key], meta.unit, `SI unit mismatch for ${key}`);
        assert.ok(us._u[key], `Missing US unit for ${key}`);
    }
    const expectedUSUnits = {
        g: "ft/s^2", m: "lb_m", W: "lb_f", L: "in", a: "in", L_tot: "in",
        R_A: "lb_f", R_B: "lb_f", M_B: "lb_f-in",
        d: "in", I: "in^4", Z: "in^3", Z_p: "in^3",
        E: "ksi", S_y: "psi", n_op: "rpm", omega: "rad/s",
        P: "hp", T: "lb_f-in", sigma_b: "psi", tau: "psi",
        sigma_vm: "psi", n_DE: "dimless",
        delta_tip: "in", theta_B: "rad", theta_tip: "rad",
        delta_allow: "in", theta_allow: "rad",
        n_delta: "dimless", n_theta: "dimless",
        f_cr: "Hz", omega_cr: "rad/s", n_cr: "rpm", r_cr: "dimless"
    };
    for (const [key, unit] of Object.entries(expectedUSUnits)) {
        assert.equal(us._u[key], unit, `US unit mismatch for ${key}`);
    }
    const close = (actual, expected, label) => {
        const tolerance = Math.max(1e-9, Math.abs(expected) * 1e-9);
        assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
    };
    close(convertUnitValue(us.m, "lb_m", "kg"), convertUnitValue(260, "lb_m", "kg"), "US rotor mass input");
    close(convertUnitValue(us.L, "in", "mm"), convertUnitValue(20, "in", "mm"), "US bearing span input");
    close(convertUnitValue(us.T, "lb_f-in", "N-m"), convertUnitValue(3500, "lb_f-in", "N-m"), "US torque input");
    const g = convertUnitValue(us.g, "ft/s^2", "m/s^2");
    const m = convertUnitValue(us.m, "lb_m", "kg");
    const L = convertUnitValue(us.L, "in", "mm");
    const a = convertUnitValue(us.a, "in", "mm");
    const d = convertUnitValue(us.d, "in", "mm");
    const E = convertUnitValue(us.E, "ksi", "GPa");
    const W = m * g;
    const I = (Math.PI * Math.pow(d, 4)) / 64;
    const E_MPa = convertUnitValue(E, "GPa", "MPa");
    const expectedTipDeflection = (W * a * a * (L + a)) / (3 * E_MPa * I);
    close(convertUnitValue(us.W, "lb_f", "N"), W, "US projected rotor weight");
    close(convertUnitValue(us.I, "in^4", "mm^4"), I, "US projected area moment of inertia");
    close(convertUnitValue(us.delta_tip, "in", "mm"), expectedTipDeflection, "US projected tip deflection");
});
test("torsional vibration scenarios normalize to SI before inertia and frequency calculations", async () => {
    const topic = await loadTopic("shafting_torsional_vibration");
    assert.ok(topic, "Missing torsional vibration topic");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    for (const [key, meta] of Object.entries(topic.varsDb)) {
        assert.equal(si._u[key], meta.unit, `SI unit mismatch for ${key}`);
        assert.ok(us._u[key], `Missing US unit for ${key}`);
    }
    const expectedUSUnits = {
        m_1: "lb_m", m_2: "lb_m", R_1: "ft", R_2: "ft",
        I_m1: "lb_m*ft^2", I_m2: "lb_m*ft^2", I_eq: "lb_m*ft^2",
        G: "ksi", d_1: "in", d_2: "in",
        L_1: "in", L_2: "in", L_tot: "in",
        J_1: "in^4", J_2: "in^4", L_eq: "in",
        k_t1: "lb_f-in/rad", k_t2: "lb_f-in/rad", k_teq: "lb_f-in/rad",
        f_nt: "Hz", omega_nt: "rad/s", n_ct: "rpm",
        L_n1: "in", L_n2: "in", theta_osc: "rad",
        T_osc: "lb_f-in", tau_osc: "psi"
    };
    for (const [key, unit] of Object.entries(expectedUSUnits)) {
        assert.equal(us._u[key], unit, `US unit mismatch for ${key}`);
    }
    const close = (actual, expected, label) => {
        const tolerance = Math.max(1e-9, Math.abs(expected) * 1e-9);
        assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual}`);
    };
    const m1 = convertUnitValue(us.m_1, "lb_m", "kg");
    const r1 = convertUnitValue(us.R_1, "ft", "m");
    const g = convertUnitValue(us.G, "ksi", "GPa");
    const d1 = convertUnitValue(us.d_1, "in", "mm");
    const l1 = convertUnitValue(us.L_1, "in", "mm");
    const inertia1 = 0.5 * m1 * r1 * r1;
    const j1 = (Math.PI * Math.pow(d1, 4)) / 32;
    const gMpa = convertUnitValue(g, "GPa", "MPa");
    const stiffness1 = convertUnitValue((gMpa * j1) / l1, "N*mm/rad", "N-m/rad");
    close(m1, convertUnitValue(130, "lb_m", "kg"), "US rotor 1 mass input");
    close(r1, convertUnitValue(0.85, "ft", "m"), "US rotor 1 radius input");
    close(convertUnitValue(us.I_m1, "lb_m*ft^2", "kg*m^2"), inertia1, "US projected rotor inertia");
    close(convertUnitValue(us.J_1, "in^4", "mm^4"), j1, "US projected shaft polar moment");
    close(convertUnitValue(us.k_t1, "lb_f-in/rad", "N-m/rad"), stiffness1, "US projected segment stiffness");
});
test("topic manifests preserve explicit model classification, assumptions, and source provenance", () => {
    const expected = new Map([
        ["engineering_economics_cash_flow_equivalence", "synthetic-teaching-model"],
        ["mathematics_measurement_uncertainty", "synthetic-teaching-model"],
        ["manufacturing_machining_parameters", "synthetic-teaching-model"],
        ["powerplant_design_piping_hydraulics", "empirical-correlation-model"]
    ]);
    for (const [id, classification] of expected) {
        const entry = TOPIC_MANIFEST.find(topic => topic.id === id);
        assert.ok(entry, "Missing manifest entry " + id);
        assert.equal(entry.modelClassification, classification);
        assert.equal(entry.empiricalValidation, false);
        assert.ok(entry.modelAssumptions.length > 0);
        assert.ok(entry.sources.length > 0);
    }
});

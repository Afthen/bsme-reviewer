import { createShaftBearingSpanSpatialView } from "../src/topics/machine_design/shafting/rigidity_deflection/diagram.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "../src/topics/index.js";
import { convertUnitValue, evaluatePhysicalAST } from "../src/cas/units/index.js";
import { parseMathAST } from "../src/cas/ast.js";
function close(actual, expected, label) {
    const tolerance = Math.max(1e-9, Math.abs(expected) * 1e-8);
    assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, received ${actual} (tolerance ${tolerance})`);
}
function inUnit(system, key, unit) {
    return convertUnitValue(system[key], system._u[key], unit);
}
function verifyRigidityGroundTruth(system) {
    const L = inUnit(system, "L", "mm");
    const a = inUnit(system, "a", "mm");
    const b = inUnit(system, "b", "mm");
    const Fv = inUnit(system, "F_v", "N");
    const Fh = inUnit(system, "F_h", "N");
    const F = Math.hypot(Fv, Fh);
    const d = inUnit(system, "d", "mm");
    const E = convertUnitValue(inUnit(system, "E", "GPa"), "GPa", "MPa");
    const sigmaAllow = inUnit(system, "sigma_allow", "MPa");
    const deltaAllow = inUnit(system, "delta_allow", "mm");
    const thetaAllow = inUnit(system, "theta_allow", "rad");
    const I = Math.PI * d ** 4 / 64;
    const Z = Math.PI * d ** 3 / 32;
    const deltaV = Fv * a ** 2 * b ** 2 / (3 * E * I * L);
    const deltaH = Fh * a ** 2 * b ** 2 / (3 * E * I * L);
    const delta = Math.hypot(deltaV, deltaH);
    const thetaA = F * a * b * (L + b) / (6 * E * I * L);
    const thetaB = F * a * b * (L + a) / (6 * E * I * L);
    const energy = convertUnitValue(0.5 * F * delta, "N*mm", "J");
    const momentNmm = F * a * b / L;
    const moment = convertUnitValue(momentNmm, "N*mm", "N-m");
    const sigmaB = momentNmm / Z;
    const Zstr = momentNmm / sigmaAllow;
    const dstr = Math.cbrt(32 * Zstr / Math.PI);
    const Irig = F * a ** 2 * b ** 2 / (3 * E * L * deltaAllow);
    const drig = (64 * Irig / Math.PI) ** 0.25;
    const Islope = F * a * b * (L + a) / (6 * E * L * thetaAllow);
    close(inUnit(system, "F", "N"), F, "resultant load");
    close(inUnit(system, "I", "mm^4"), I, "area moment of inertia");
    close(inUnit(system, "Z", "mm^3"), Z, "section modulus");
    close(inUnit(system, "delta_v", "mm"), deltaV, "vertical deflection");
    close(inUnit(system, "delta_h", "mm"), deltaH, "horizontal deflection");
    close(inUnit(system, "delta", "mm"), delta, "resultant deflection");
    close(inUnit(system, "theta_A", "rad"), thetaA, "bearing A slope");
    close(inUnit(system, "theta_B", "rad"), thetaB, "bearing B slope");
    close(inUnit(system, "U_b", "J"), energy, "bending strain energy");
    close(inUnit(system, "M", "N-m"), moment, "peak bending moment");
    close(inUnit(system, "sigma_b", "MPa"), sigmaB, "bending stress");
    close(inUnit(system, "Z_str", "mm^3"), Zstr, "strength section modulus");
    close(inUnit(system, "d_str", "mm"), dstr, "strength-governed diameter");
    close(inUnit(system, "I_rig", "mm^4"), Irig, "deflection-required inertia");
    close(inUnit(system, "d_rig", "mm"), drig, "deflection-governed diameter");
    close(inUnit(system, "I_slope", "mm^4"), Islope, "slope-required inertia");
    close(inUnit(system, "n_delta", "dimless"), deltaAllow / delta, "deflection margin");
    close(inUnit(system, "n_theta", "dimless"), thetaAllow / thetaB, "bearing slope margin");
    close(inUnit(system, "n_str", "dimless"), sigmaAllow / sigmaB, "strength margin");
}
function verifyStaticStrengthGroundTruth(system) {
    const nOp = inUnit(system, "n_op", "rpm");
    const omega = convertUnitValue(nOp, "rpm", "rad/s");
    const Mh = inUnit(system, "M_h", "N-m");
    const Mv = inUnit(system, "M_v", "N-m");
    const M = Math.hypot(Mh, Mv);
    const T = inUnit(system, "T", "N-m");
    const Sy = inUnit(system, "S_y", "MPa");
    const Fa = inUnit(system, "F_a", "N");
    const nDE = inUnit(system, "n_DE", "dimless");
    const kd = inUnit(system, "k_d", "dimless");
    const P = convertUnitValue(T * omega, "N-m/s", "kW");
    const Zp = convertUnitValue(nDE * Math.sqrt(4 * M ** 2 + 3 * T ** 2) / Sy, "N-m/MPa", "mm^3");
    const d = Math.cbrt(16 * Zp / Math.PI);
    const A = Math.PI * d ** 2 / 4;
    const Z = Math.PI * d ** 3 / 32;
    const sigmaB = convertUnitValue(M, "N-m", "N-mm") / Z;
    const tau = convertUnitValue(T, "N-m", "N-mm") / Zp;
    const Te = Math.hypot(M, T);
    const Me = 0.5 * (M + Te);
    const tauMax = convertUnitValue(Te, "N-m", "N-mm") / Zp;
    const Ssy = 0.5 * Sy;
    const nMSS = Ssy / tauMax;
    const sigmaVm = Math.hypot(sigmaB, Math.sqrt(3) * tau);
    const outer = d / Math.cbrt(1 - kd ** 4);
    const inner = kd * outer;
    const hollowArea = Math.PI * (outer ** 2 - inner ** 2) / 4;
    const weightSavings = (A - hollowArea) / A * 100;
    const sigmaA = Fa / A;
    const sigmaX = sigmaA + sigmaB;
    const sigmaCombined = Math.hypot(sigmaX, Math.sqrt(3) * tau);
    const nCombined = Sy / sigmaCombined;
    close(inUnit(system, "omega", "rad/s"), omega, "angular velocity");
    close(inUnit(system, "P", "kW"), P, "transmitted power");
    close(inUnit(system, "M", "N-m"), M, "resultant bending moment");
    close(inUnit(system, "Z_p", "mm^3"), Zp, "polar section modulus");
    close(inUnit(system, "d", "mm"), d, "solid shaft diameter");
    close(inUnit(system, "A", "mm^2"), A, "solid shaft area");
    close(inUnit(system, "Z", "mm^3"), Z, "flexural section modulus");
    close(inUnit(system, "sigma_b", "MPa"), sigmaB, "bending stress");
    close(inUnit(system, "tau", "MPa"), tau, "torsional shear stress");
    close(inUnit(system, "T_e", "N-m"), Te, "equivalent twisting moment");
    close(inUnit(system, "M_e", "N-m"), Me, "equivalent bending moment");
    close(inUnit(system, "tau_max", "MPa"), tauMax, "maximum shear stress");
    close(inUnit(system, "S_sy", "MPa"), Ssy, "Tresca shear yield strength");
    close(inUnit(system, "n_MSS", "dimless"), nMSS, "Tresca factor of safety");
    close(inUnit(system, "sigma_vm", "MPa"), sigmaVm, "von Mises stress");
    close(inUnit(system, "d_o", "mm"), outer, "hollow outer diameter");
    close(inUnit(system, "d_i", "mm"), inner, "hollow inner diameter");
    close(inUnit(system, "A_hol", "mm^2"), hollowArea, "hollow shaft area");
    close(inUnit(system, "eta_wt", "%"), weightSavings, "material weight savings");
    close(inUnit(system, "sigma_a", "MPa"), sigmaA, "direct axial stress");
    close(inUnit(system, "sigma_x", "MPa"), sigmaX, "combined normal stress");
    close(inUnit(system, "sigma_comb", "MPa"), sigmaCombined, "combined von Mises stress");
    close(inUnit(system, "n_comb", "dimless"), nCombined, "combined factor of safety");
}
test("shaft rigidity/deflection preserves both source scenarios and calculates in SI", async () => {
    const topic = await loadTopic("shafting_rigidity_deflection");
    assert.ok(topic, "rigidity/deflection topic must be registered");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    assert.equal(si.sys, "SI");
    assert.equal(us.sys, "US");
    close(si.L, 600, "SI source bearing span");
    close(us.L, 24, "US source bearing span");
    close(si.E, 200, "SI source modulus");
    close(us.E, 29000, "US source modulus");
    close(si.F_v, 4000, "SI source vertical load");
    close(us.F_v, 900, "US source vertical load");
    assert.equal(si._u.E, "GPa");
    assert.equal(us._u.E, "ksi");
    assert.equal(si._u.delta, "mm");
    assert.equal(us._u.delta, "in");
    verifyRigidityGroundTruth(si);
    verifyRigidityGroundTruth(us);
    assert.throws(() => topic.createSystem({ sys: "metric" }), RangeError);
});
test("static combined shaft strength preserves both source scenarios and calculates in SI", async () => {
    const topic = await loadTopic("shafting_static_combined_strength");
    assert.ok(topic, "static combined strength topic must be registered");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    assert.equal(si.sys, "SI");
    assert.equal(us.sys, "US");
    close(si.M_h, 300, "SI source horizontal moment");
    close(us.M_h, 2700, "US source horizontal moment");
    close(si.T, 600, "SI source torque");
    close(us.T, 5400, "US source torque");
    close(si.S_y, 350, "SI source yield strength");
    close(us.S_y, 50000, "US source yield strength");
    assert.equal(si._u.S_y, "MPa");
    assert.equal(us._u.S_y, "psi");
    assert.equal(si._u.d, "mm");
    assert.equal(us._u.d, "in");
    verifyStaticStrengthGroundTruth(si);
    verifyStaticStrengthGroundTruth(us);
    assert.throws(() => topic.createSystem({ sys: "metric" }), RangeError);
});
test("shared shaft relation graphs preserve rpm-to-rad/s conversion across every consumer", async () => {
    const consumerIds = [
        "shafting_asme_design",
        "shafting_critical_speed",
        "shafting_rigidity_torsion",
        "shafting_overhung_design",
        "shafting_power_and_loads",
        "shafting_static_combined_strength",
        "couplings_rigid_flange",
        "couplings_rigid_sleeve",
        "couplings_flexible_bushed_pin",
        "couplings_flexible_torsional_behavior",
        "couplings_flexible_universal_joint"
    ];
    const n_op = 1200;
    const omega = 2 * Math.PI * n_op / 60;
    const state = {
        n_op, omega,
        _u: { n_op: "rpm", omega: "rad/s" }
    };
    for (const id of consumerIds) {
        const topic = await loadTopic(id);
        assert.ok(topic, "missing shared shaft relation consumer " + id);
        const relation = topic.equations.find(item => item.id === "eq_base_shaft_omega");
        assert.ok(relation, id + " must include the shared angular-velocity relation");
        assert.equal(topic.varsDb.n_op.unit, "rpm", id + " schema rpm input unit");
        assert.equal(topic.varsDb.omega.unit, "rad/s", id + " schema angular output unit");
        assert.equal(relation.requiredUnits?.n_op, "rad/s", id + " relation calculation frame must normalize rpm input to rad/s");
        assert.equal(relation.requiredUnits?.omega, "rad/s", id + " relation output calculation frame must be rad/s");
        const rhs = relation.baseFormula.split("=")[1]?.trim();
        assert.ok(rhs, id + " shared angular-velocity relation must be an equality");
        const result = evaluatePhysicalAST(parseMathAST(rhs), state, "omega", topic.varsDb, relation.requiredUnits || null);
        close(result.value, omega, id + " rpm-to-rad/s compiled relation");
        assert.equal(result.dimensionalAudit?.status, "consistent", id + " shared angular-velocity dimensional contract");
    }
});
test("critical-speed relations convert angular frequency, cyclic frequency, and rpm correctly", async () => {
    const topic = await loadTopic("shafting_critical_speed");
    const omega_1 = 211.1;
    const omega_2 = 264.7;
    const omega_R = 300;
    const omega_D = 150;
    const f_op = 20;
    const expected = [
        ["eq_shaft_cr_f1", "f_1", omega_1 / (2 * Math.PI), "Hz"],
        ["eq_shaft_cr_f2", "f_2", omega_2 / (2 * Math.PI), "Hz"],
        ["eq_shaft_cr_fR", "f_R", omega_R / (2 * Math.PI), "Hz"],
        ["eq_shaft_cr_omega_d", "f_D", omega_D / (2 * Math.PI), "Hz"],
        ["eq_shaft_cr_nd", "n_D", 60 * omega_D / (2 * Math.PI), "rpm"],
        ["eq_shaft_cr_fop", "omega", 2 * Math.PI * f_op, "rad/s"]
    ];
    const state = {
        omega_1, omega_2, omega_R, omega_D,
        f_1: omega_1 / (2 * Math.PI),
        f_2: omega_2 / (2 * Math.PI),
        f_R: omega_R / (2 * Math.PI),
        f_D: omega_D / (2 * Math.PI),
        n_D: 60 * omega_D / (2 * Math.PI),
        f_op, omega: 2 * Math.PI * f_op,
        _u: {
            omega_1: "rad/s", omega_2: "rad/s", omega_R: "rad/s", omega_D: "rad/s",
            f_1: "Hz", f_2: "Hz", f_R: "Hz", f_D: "Hz",
            n_D: "rpm", f_op: "Hz", omega: "rad/s"
        }
    };
    const relations = new Map(topic.equations.map(item => [item.id, item]));
    for (const [id, target, value, unit] of expected) {
        const relation = relations.get(id);
        assert.ok(relation, "missing critical-speed conversion relation " + id);
        const rhs = relation.baseFormula.split("=")[1]?.trim();
        assert.ok(rhs, "critical-speed conversion must be an equality " + id);
        const result = evaluatePhysicalAST(parseMathAST(rhs), state, target, topic.varsDb, relation.requiredUnits || null);
        close(result.value, value, id + " compiled conversion");
        assert.equal(state._u[target], unit, id + " expected output unit");
        assert.equal(result.dimensionalAudit?.status, "consistent", id + " dimensional contract");
    }
});
test("Shigley Example 7-5 separates combined Rayleigh deflections from isolated Dunkerley deflections", async () => {
    const topic = await loadTopic("shafting_critical_speed");
    assert.ok(topic, "critical-speed topic must be registered");
    // Shigley's Mechanical Engineering Design, 10th ed., Ch. 7, Example 7-5.
    // Published influence coefficients (in/lbf): delta11=2.061e-4,
    // delta22=3.534e-4, delta12=delta21=2.224e-4; gear weights are 35 and 55 lbf.
    const W1 = convertUnitValue(35, "lb_f", "N");
    const W2 = convertUnitValue(55, "lb_f", "N");
    const g = 9.80665;
    const m_1 = W1 / g;
    const m_2 = W2 / g;
    const alpha11 = 2.061e-4;
    const alpha22 = 3.534e-4;
    const alpha12 = 2.224e-4;
    const delta_11_in = 35 * alpha11;
    const delta_22_in = 55 * alpha22;
    const delta_1_in = 35 * alpha11 + 55 * alpha12;
    const delta_2_in = 35 * alpha12 + 55 * alpha22;
    const delta_11 = convertUnitValue(delta_11_in, "in", "m");
    const delta_22 = convertUnitValue(delta_22_in, "in", "m");
    const delta_1 = convertUnitValue(delta_1_in, "in", "m");
    const delta_2 = convertUnitValue(delta_2_in, "in", "m");
    const omega_1 = Math.sqrt(g / delta_11);
    const omega_2 = Math.sqrt(g / delta_22);
    const omega_R = Math.sqrt(g * (m_1 * delta_1 + m_2 * delta_2) /
        (m_1 * delta_1 ** 2 + m_2 * delta_2 ** 2));
    const omega_D = 1 / Math.hypot(1 / omega_1, 1 / omega_2);
    const f_1 = omega_1 / (2 * Math.PI);
    const f_2 = omega_2 / (2 * Math.PI);
    const f_R = omega_R / (2 * Math.PI);
    const f_D = omega_D / (2 * Math.PI);
    const n_D = 60 * f_D;
    close(delta_1_in, 0.0194455, "Shigley combined rotor-1 deflection");
    close(delta_2_in, 0.027221, "Shigley combined rotor-2 deflection");
    assert.ok(Math.abs(omega_R - 124.8) < 0.01, "Shigley Rayleigh angular speed rounds to 124.8 rad/s");
    assert.ok(Math.abs(omega_D - 120.3) < 0.1, "Shigley Dunkerley angular speed rounds to 120.3 rad/s");
    assert.ok(Math.abs(n_D - 1149) < 1, "Shigley Dunkerley speed rounds to 1149 rpm");
    const state = {
        g, m_1, m_2, delta_1, delta_2, delta_11, delta_22,
        omega_1, omega_2, omega_R, omega_D, f_1, f_2, f_R, f_D, n_D,
        _u: {
            g: "m/s^2", m_1: "kg", m_2: "kg",
            delta_1: "m", delta_2: "m", delta_11: "m", delta_22: "m",
            omega_1: "rad/s", omega_2: "rad/s", omega_R: "rad/s", omega_D: "rad/s",
            f_1: "Hz", f_2: "Hz", f_R: "Hz", f_D: "Hz", n_D: "rpm"
        }
    };
    const expected = [
        ["eq_shaft_cr_omega1", "omega_1", omega_1],
        ["eq_shaft_cr_omega2", "omega_2", omega_2],
        ["eq_shaft_cr_rayleigh", "omega_R", omega_R],
        ["eq_shaft_cr_dunkerley", "omega_D", omega_D],
        ["eq_shaft_cr_f1", "f_1", f_1],
        ["eq_shaft_cr_f2", "f_2", f_2],
        ["eq_shaft_cr_fR", "f_R", f_R],
        ["eq_shaft_cr_omega_d", "f_D", f_D],
        ["eq_shaft_cr_nd", "n_D", n_D]
    ];
    const relations = new Map(topic.equations.map(item => [item.id, item]));
    for (const [id, target, value] of expected) {
        const relation = relations.get(id);
        assert.ok(relation, "missing Shigley Example 7-5 relation " + id);
        const rhs = relation.baseFormula.split("=")[1]?.trim();
        assert.ok(rhs, "malformed Shigley relation " + id);
        const result = evaluatePhysicalAST(parseMathAST(rhs), state, target, topic.varsDb);
        close(result.value, value, "Shigley compiled " + id);
    }
    assert.ok(omega_R > omega_D, "Rayleigh should be the higher estimate and Dunkerley the lower estimate");
});
test("critical-speed generator keeps combined and isolated deflections separate and SI/US equivalent", async () => {
    const topic = await loadTopic("shafting_critical_speed");
    const si = topic.createSystem({ sys: "SI" });
    const us = topic.createSystem({ sys: "US" });
    for (const key of ["delta_11", "delta_22"]) {
        close(convertUnitValue(si[key], si._u[key], "mm"), convertUnitValue(us[key], us._u[key], "mm"), key + " SI/US parity");
    }
    for (const key of ["omega_1", "omega_2", "omega_D", "omega_R"]) {
        assert.equal(si._u[key], "rad/s", key + " SI output unit");
        assert.equal(us._u[key], "rad/s", key + " US output unit");
    }
    assert.ok(si.delta_11 < si.delta_1 && si.delta_22 < si.delta_2, "isolated self-deflections remain distinct from combined total deflections");
    assert.ok(us.delta_11 < us.delta_1 && us.delta_22 < us.delta_2, "US isolated self-deflections remain distinct from combined total deflections");
});
test("shaft bearing-span diagram preserves canonical geometry and rejects invalid span partitions", async () => {
    const topic = await loadTopic("shafting_rigidity_deflection");
    assert.ok(topic, "rigidity/deflection topic must be registered");
    const system = topic.createSystem({ sys: "SI" });
    const view = createShaftBearingSpanSpatialView(system);
    assert.equal(view.title, "Simply supported shaft span with a transverse point load");
    assert.equal(view.projection.representation.semanticClass, "physical-geometry");
    assert.equal(view.projection.frame.unit, "mm");
    assert.equal(view.projection.frame.yDirection, "up");
    assert.equal(view.projection.nodes.length, 5);
    assert.equal(view.projection.annotations.length, 6);
    assert.equal(view.projection.annotations.find(annotation => annotation.id === "load-label")?.text, "F_v");
    assert.ok(Number.isFinite(view.layout.bounds.maxX));
    assert.throws(() => createShaftBearingSpanSpatialView({ L: 600, a: 360, b: 250 }), RangeError);
});

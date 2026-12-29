/**
 * Coupling-specific physical regression tests.
 * The derivation matrix checks graph inversion and unit restatement; these tests
 * independently pin the SI/US ground-truth calculations and taxonomy wiring.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "../src/topics/index.js";
import { calculateCardanVelocityRatio } from "../src/topics/machine_design/couplings/flexible/kinematic_joints/single_cardan_joint/system.js";
import { convertUnitValue } from "../src/cas/units/index.js";
const EXPECTED_PATHS = {
    couplings_rigid_flange: ["Couplings", "Rigid"],
    couplings_rigid_sleeve: ["Couplings", "Rigid"],
    couplings_flexible_bushed_pin: ["Couplings", "Flexible"],
    couplings_flexible_torsional_behavior: ["Couplings", "Flexible"],
    couplings_flexible_universal_joint: ["Couplings", "Flexible", "Kinematic Joints"]
};
function close(actual, expected, label) {
    const tolerance = Math.max(1, Math.abs(expected)) * 1e-10;
    assert.ok(Number.isFinite(actual), label + " must be finite");
    assert.ok(Math.abs(actual - expected) <= tolerance, label + ": expected " + expected + ", received " + actual);
}
test("Couplings register as recursive Machine Design leaves", async () => {
    const entries = TOPIC_MANIFEST.filter(entry => entry.id.startsWith("couplings_"));
    assert.equal(entries.length, Object.keys(EXPECTED_PATHS).length);
    for (const entry of entries) {
        assert.deepEqual(entry.categoryPath, EXPECTED_PATHS[entry.id], entry.id + " category path");
        assert.equal(entry.subject, "Machine Design");
        assert.equal(entry.category, "Couplings");
        const topic = await loadTopic(entry.id);
        assert.ok(topic, "topic should load: " + entry.id);
        assert.deepEqual(topic.categoryPath, EXPECTED_PATHS[entry.id]);
        for (const rel of topic.solverRelations) {
            assert.equal("categoryPath" in rel, false, rel.id + " remains topic-agnostic");
            assert.equal("topicId" in rel, false, rel.id + " remains topic-agnostic");
        }
    }
});
test("Coupling schemas are numerically complete and carry both unit systems", async () => {
    for (const id of Object.keys(EXPECTED_PATHS)) {
        const topic = await loadTopic(id);
        for (const sys of ["SI", "US"]) {
            const state = topic.createSystem({ sys });
            for (const [key, meta] of Object.entries(topic.varsDb)) {
                if (meta.isAbstract)
                    continue;
                assert.ok(Number.isFinite(state[key]), id + "[" + sys + "]." + key + " must be numeric");
                assert.ok(state._u[key], id + "[" + sys + "]._u." + key + " must exist");
            }
            for (const rel of topic.solverRelations) {
                for (const key of rel.nodes || []) {
                    assert.ok(topic.varsDb[key], id + " relation " + rel.id + " references " + key);
                }
            }
            close(state.omega, (2 * Math.PI * state.n_op) / 60, id + "[" + sys + "] shaft speed");
            close(state.T_des, state.K_s * state.T, id + "[" + sys + "] design torque");
            close(state.P, sys === "US" ? (state.T * state.omega) / 6600 : (state.T * state.omega) / 1000, id + "[" + sys + "] power/torque consistency");
        }
    }
});
test("Flange coupling bolt group, hub, flange, and key interface match independent arithmetic", async () => {
    const topic = await loadTopic("couplings_rigid_flange");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        const torqueScale = sys === "SI" ? 1000 : 1;
        close(s.r_b_f, s.D_pc_f / 2, sys + " bolt-circle radius");
        close(s.F_b, s.T_des * torqueScale / (s.N_b * s.r_b_f), sys + " bolt force");
        close(s.A_b, Math.PI * s.d_b ** 2 / 4, sys + " bolt area");
        close(s.tau_b, s.F_b / s.A_b, sys + " bolt shear stress");
        close(s.J_h, Math.PI * (s.D_h ** 4 - s.d_sh ** 4) / 32, sys + " hub polar moment");
        close(s.tau_h, s.T_des * torqueScale * (s.D_h / 2) / s.J_h, sys + " hub shear stress");
        close(s.tau_f, 2 * s.T_des * torqueScale / (Math.PI * s.D_h ** 2 * s.t_f), sys + " flange junction stress");
        close(s.F_key, 2 * s.T_des * torqueScale / s.d_sh, sys + " shaft-key tangential load");
    }
});
test("Sleeve coupling annular torsion and key interface match independent arithmetic", async () => {
    const topic = await loadTopic("couplings_rigid_sleeve");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        const torqueScale = sys === "SI" ? 1000 : 1;
        close(s.J_muff, Math.PI * (s.D_muff ** 4 - s.d_muff ** 4) / 32, sys + " sleeve polar moment");
        close(s.tau_muff, s.T_des * torqueScale * (s.D_muff / 2) / s.J_muff, sys + " sleeve shear stress");
        close(s.F_key_muff, 2 * s.T_des * torqueScale / s.d_muff, sys + " sleeve key load");
    }
});
test("Bushed-pin force sharing, pin shear/bending, and bush bearing match independent arithmetic", async () => {
    const topic = await loadTopic("couplings_flexible_bushed_pin");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        const momentScale = sys === "SI" ? 1000 : 1;
        close(s.r_pin, s.D_pc_pin / 2, sys + " pin-circle radius");
        close(s.F_pin, s.T_des * (sys === "SI" ? 1000 : 1) / (s.N_pin * s.r_pin), sys + " pin force");
        close(s.A_pin, Math.PI * s.d_pin ** 2 / 4, sys + " pin area");
        close(s.tau_pin, s.F_pin / s.A_pin, sys + " pin shear stress");
        close(s.M_pin, s.F_pin * s.e_pin / momentScale, sys + " pin bending moment");
        close(s.Z_pin, Math.PI * s.d_pin ** 3 / 32, sys + " pin section modulus");
        close(s.sigma_pin, s.F_pin * s.e_pin / s.Z_pin, sys + " pin bending stress");
        close(s.p_bush, s.F_pin / (s.d_pin * s.L_bush), sys + " bush projected pressure");
    }
});
test("Flexible coupling torsional stiffness and stored elastic energy are coherent", async () => {
    const topic = await loadTopic("couplings_flexible_torsional_behavior");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        close(s.T_des, s.k_tc * s.theta_twist, sys + " torque-twist law");
        close(s.U_cpl, 0.5 * s.T_des * s.theta_twist, sys + " stored elastic energy");
    }
});
test("Single Hooke's joint instantaneous speed ratio matches independent kinematics", async () => {
    const topic = await loadTopic("couplings_flexible_universal_joint");
    for (const sys of ["SI", "US"]) {
        const s = topic.createSystem({ sys });
        const beta = s.beta * Math.PI / 180;
        const theta = s.theta_in * Math.PI / 180;
        const expectedRatio = Math.cos(beta) /
            (1 - Math.sin(beta) ** 2 * Math.sin(theta) ** 2);
        close(s.R_v, expectedRatio, sys + " Cardan velocity ratio");
        close(s.omega_out, s.omega_in * expectedRatio, sys + " output angular velocity");
    }
});
test("Shared common relations receive isolated metadata in every coupling leaf", async () => {
    const ids = Object.keys(EXPECTED_PATHS);
    const topics = await Promise.all(ids.map(loadTopic));
    const sharedByTopic = topics.map(topic => {
        const relation = topic.solverRelations.find(rel => rel.id === "eq_base_shaft_omega");
        assert.ok(relation, topic.id + " must include the common shaft angular-velocity relation");
        return { topic, relation };
    });
    for (const { relation } of sharedByTopic) {
        assert.equal("subject" in relation, false);
        assert.equal("categoryPath" in relation, false);
        assert.equal("topicId" in relation, false);
    }
    for (let i = 1; i < sharedByTopic.length; i++) {
        assert.strictEqual(sharedByTopic[i].relation, sharedByTopic[0].relation, "shared equations remain one canonical relation object across topic leaves");
    }
});
test("SI and US coupling fixtures are independent synthetic scenarios, not unit projections", async () => {
    const baseTopic = await loadTopic("couplings_rigid_flange");
    const siBase = baseTopic.createSystem({ sys: "SI" });
    const usBase = baseTopic.createSystem({ sys: "US" });
    const siPowerW = convertUnitValue(siBase.P, "kW", "W");
    const usPowerW = convertUnitValue(usBase.P, "hp", "W");
    assert.equal(siBase.n_op, usBase.n_op);
    assert.equal(siBase.P, 20);
    assert.equal(usBase.P, 25);
    assert.ok(Math.abs(siPowerW - usPowerW) > 1000, "20 kW and 25 hp must remain explicitly distinct synthetic operating scenarios");
    const flexible = await loadTopic("couplings_flexible_torsional_behavior");
    const si = flexible.createSystem({ sys: "SI" });
    const us = flexible.createSystem({ sys: "US" });
    const siStiffnessInUS = convertUnitValue(si.k_tc, "N-m/rad", "lb_f-in/rad");
    assert.equal(si.k_tc, 25000);
    assert.equal(us.k_tc, 20000);
    assert.ok(Math.abs(siStiffnessInUS - us.k_tc) > 100000, "the hypothetical stiffness fixtures are not equivalent SI/US projections");
});
test("Single Cardan velocity ratio matches an independent coordinate-derivative sweep", async () => {
    const topic = await loadTopic("couplings_flexible_universal_joint");
    assert.deepEqual(topic.varsDb.beta.domain, {
        min: 0, minInclusive: true, max: 90, maxInclusive: false
    });
    const operatingAngles = [0, 10, 25, 45, 70];
    const stepRadians = 1e-5;
    for (const betaDegrees of operatingAngles) {
        const beta = betaDegrees * Math.PI / 180;
        const outputAngle = theta => Math.atan2(Math.cos(beta) * Math.sin(theta), Math.cos(theta));
        const sweep = [];
        for (let thetaDegrees = 0; thetaDegrees < 360; thetaDegrees += 1) {
            const theta = thetaDegrees * Math.PI / 180;
            const ratio = calculateCardanVelocityRatio(betaDegrees, thetaDegrees);
            const before = outputAngle(theta - stepRadians);
            const after = outputAngle(theta + stepRadians);
            const wrappedDelta = Math.atan2(Math.sin(after - before), Math.cos(after - before));
            const independentDerivative = wrappedDelta / (2 * stepRadians);
            const tolerance = Math.max(1, Math.abs(ratio)) * 2e-8;
            assert.ok(Math.abs(ratio - independentDerivative) <= tolerance, "beta=" + betaDegrees + " theta=" + thetaDegrees +
                " ratio=" + ratio + " independent derivative=" + independentDerivative);
            close(calculateCardanVelocityRatio(betaDegrees, thetaDegrees + 360), ratio, "360-degree periodicity beta=" + betaDegrees + " theta=" + thetaDegrees);
            sweep.push({ thetaDegrees, ratio });
        }
        const minimum = Math.min(...sweep.map(point => point.ratio));
        const maximum = Math.max(...sweep.map(point => point.ratio));
        close(minimum, Math.cos(beta), "minimum ratio cos(beta), beta=" + betaDegrees);
        close(maximum, 1 / Math.cos(beta), "maximum ratio sec(beta), beta=" + betaDegrees);
        for (const thetaDegrees of [0, 180]) {
            close(calculateCardanVelocityRatio(betaDegrees, thetaDegrees), minimum, "minimum extremum beta=" + betaDegrees + " theta=" + thetaDegrees);
        }
        for (const thetaDegrees of [90, 270]) {
            close(calculateCardanVelocityRatio(betaDegrees, thetaDegrees), maximum, "maximum extremum beta=" + betaDegrees + " theta=" + thetaDegrees);
        }
    }
});
test("Single Cardan ground-truth output speed uses the verified ratio in both unit modes", async () => {
    const topic = await loadTopic("couplings_flexible_universal_joint");
    for (const sys of ["SI", "US"]) {
        const system = topic.createSystem({ sys });
        close(system.beta, 20, sys + " fixture operating angle remains unchanged");
        close(system.theta_in, 35, sys + " fixture input angle remains unchanged");
        const expectedRatio = calculateCardanVelocityRatio(system.beta, system.theta_in);
        close(system.R_v, expectedRatio, sys + " reported ratio must use the verified helper");
        close(system.omega_out, expectedRatio * system.omega_in, sys + " output angular velocity must equal verified ratio times input speed");
    }
});
test("Single Cardan kinematics stay finite near singularity and reject the singular operating angle", () => {
    const beta = 89.9;
    const peak = calculateCardanVelocityRatio(beta, 90);
    assert.ok(Number.isFinite(peak) && peak > 500, "near-singular peak must remain finite and large");
    close(peak, 1 / Math.cos(beta * Math.PI / 180), "near-singular secant peak");
    assert.throws(() => calculateCardanVelocityRatio(90, 90), RangeError);
    assert.throws(() => calculateCardanVelocityRatio(90.001, 0), RangeError);
    assert.throws(() => calculateCardanVelocityRatio(-0.001, 0), RangeError);
    assert.throws(() => calculateCardanVelocityRatio(20, NaN), RangeError);
});

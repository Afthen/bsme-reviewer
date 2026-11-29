/**
 * Coupling-specific physical regression tests.
 * The derivation matrix checks graph inversion and unit restatement; these tests
 * independently pin the SI/US ground-truth calculations and taxonomy wiring.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "../src/topics/index.js";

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
  assert.ok(Math.abs(actual - expected) <= tolerance,
    label + ": expected " + expected + ", received " + actual);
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
    for (const rel of topic.relations) {
      assert.deepEqual(rel.categoryPath, EXPECTED_PATHS[entry.id], rel.id + " recursive path");
      assert.equal(rel.topicId, entry.id, rel.id + " topic-local metadata");
    }
  }
});

test("Coupling schemas are numerically complete and carry both unit systems", async () => {
  for (const id of Object.keys(EXPECTED_PATHS)) {
    const topic = await loadTopic(id);
    for (const sys of ["SI", "US"]) {
      const state = topic.createSystem({ sys });
      for (const [key, meta] of Object.entries(topic.varsDb)) {
        if (meta.isAbstract) continue;
        assert.ok(Number.isFinite(state[key]), id + "[" + sys + "]." + key + " must be numeric");
        assert.ok(state._u[key], id + "[" + sys + "]._u." + key + " must exist");
      }
      for (const rel of topic.relations) {
        for (const key of rel.nodes || []) {
          assert.ok(topic.varsDb[key], id + " relation " + rel.id + " references " + key);
        }
      }
      close(state.omega, (2 * Math.PI * state.n_op) / 60, id + "[" + sys + "] shaft speed");
      close(state.T_des, state.K_s * state.T, id + "[" + sys + "] design torque");
      close(
        state.P,
        sys === "US" ? (state.T * state.omega) / 6600 : (state.T * state.omega) / 1000,
        id + "[" + sys + "] power/torque consistency"
      );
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
    const relation = topic.relations.find(rel => rel.id === "eq_base_shaft_omega");
    assert.ok(relation, topic.id + " must include the common shaft angular-velocity relation");
    return { topic, relation };
  });

  for (const { topic, relation } of sharedByTopic) {
    assert.equal(relation.topicId, topic.id);
    assert.deepEqual(relation.categoryPath, EXPECTED_PATHS[topic.id]);
  }
  for (let i = 0; i < sharedByTopic.length; i++) {
    for (let j = i + 1; j < sharedByTopic.length; j++) {
      assert.notStrictEqual(
        sharedByTopic[i].relation,
        sharedByTopic[j].relation,
        "each topic must receive its own metadata-bearing relation object"
      );
    }
  }
});

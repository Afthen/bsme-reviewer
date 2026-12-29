import test from "node:test";
import assert from "node:assert/strict";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { COUPLING_BASE_VARS } from "../src/topics/machine_design/couplings/common/schema.js";
import { BUSHED_PIN_COUPLING_VARS_DB } from "../src/topics/machine_design/couplings/flexible/bushed_pin_coupling/schema.js";
import { FLANGE_COUPLING_VARS_DB } from "../src/topics/machine_design/couplings/rigid/flange_coupling/schema.js";
import { FLEXIBLE_TORSION_VARS_DB } from "../src/topics/machine_design/couplings/flexible/torsional_behavior/schema.js";
import { SLEEVE_COUPLING_VARS_DB } from "../src/topics/machine_design/couplings/rigid/sleeve_coupling/schema.js";
import { COUPLING_BASE_RELATIONS } from "../src/topics/machine_design/couplings/common/relations.js";
import { FLEXIBLE_TORSION_RELATIONS } from "../src/topics/machine_design/couplings/flexible/torsional_behavior/relations.js";
import { SLEEVE_COUPLING_RELATIONS } from "../src/topics/machine_design/couplings/rigid/sleeve_coupling/relations.js";
import { SHAFT_KEYS_VARS_DB } from "../src/topics/machine_design/keys/shaft_keys/schema.js";
test("coupling schemas share canonical shaft torque, speed and service-factor contracts", () => {
    for (const schema of [BUSHED_PIN_COUPLING_VARS_DB, FLANGE_COUPLING_VARS_DB]) {
        assert.equal(schema.n_op, COUPLING_BASE_VARS.n_op);
        assert.equal(schema.omega, COUPLING_BASE_VARS.omega);
        assert.equal(schema.T_des, COUPLING_BASE_VARS.T_des);
        assert.equal(schema.K_s, COUPLING_BASE_VARS.K_s);
        assert.ok(Object.isFrozen(schema));
    }
    assert.equal(COUPLING_BASE_VARS.T_des.dimension, DIMENSIONS.TORQUE);
    assert.equal(COUPLING_BASE_VARS.K_s.dimension, DIMENSIONS.DIMENSIONLESS);
    assert.equal(BUSHED_PIN_COUPLING_VARS_DB.N_pin.dimension, DIMENSIONS.DIMENSIONLESS);
    assert.equal(FLANGE_COUPLING_VARS_DB.N_b.dimension, DIMENSIONS.DIMENSIONLESS);
});
test("shaft-key schema retains torque, force, geometry and strength dimensions", () => {
    assert.equal(SHAFT_KEYS_VARS_DB.T.dimension, DIMENSIONS.TORQUE);
    assert.equal(SHAFT_KEYS_VARS_DB.F_t.dimension, DIMENSIONS.FORCE);
    assert.equal(SHAFT_KEYS_VARS_DB.d_s.dimension, DIMENSIONS.LENGTH);
    assert.equal(SHAFT_KEYS_VARS_DB.tau_k.dimension, DIMENSIONS.STRESS);
    assert.ok(Object.isFrozen(SHAFT_KEYS_VARS_DB));
});
test("torsional and sleeve coupling schemas preserve physical dimensions and shared operating quantities", () => {
    for (const schema of [FLEXIBLE_TORSION_VARS_DB, SLEEVE_COUPLING_VARS_DB]) {
        assert.equal(schema.n_op, COUPLING_BASE_VARS.n_op);
        assert.equal(schema.omega, COUPLING_BASE_VARS.omega);
        assert.equal(schema.T_des, COUPLING_BASE_VARS.T_des);
        assert.equal(schema.K_s, COUPLING_BASE_VARS.K_s);
        assert.ok(Object.isFrozen(schema));
    }
    assert.equal(FLEXIBLE_TORSION_VARS_DB.k_tc.dimension, DIMENSIONS.TORSIONAL_STIFFNESS);
    assert.equal(FLEXIBLE_TORSION_VARS_DB.theta_twist.dimension, DIMENSIONS.ANGLE);
    assert.equal(FLEXIBLE_TORSION_VARS_DB.U_cpl.dimension, DIMENSIONS.ENERGY);
    assert.equal(SLEEVE_COUPLING_VARS_DB.D_muff.dimension, DIMENSIONS.LENGTH);
    assert.equal(SLEEVE_COUPLING_VARS_DB.d_muff.dimension, DIMENSIONS.LENGTH);
    assert.equal(SLEEVE_COUPLING_VARS_DB.J_muff.dimension, DIMENSIONS.SECOND_MOMENT_OF_AREA);
    assert.equal(SLEEVE_COUPLING_VARS_DB.tau_muff.dimension, DIMENSIONS.STRESS);
    assert.equal(SLEEVE_COUPLING_VARS_DB.F_key_muff.dimension, DIMENSIONS.FORCE);
});
test("coupling relation families retain canonical shared operating laws and unique equation identities", () => {
    for (const family of [COUPLING_BASE_RELATIONS, FLEXIBLE_TORSION_RELATIONS, SLEEVE_COUPLING_RELATIONS]) {
        const ids = family.map(relation => relation.id);
        assert.equal(new Set(ids).size, ids.length);
        assert.ok(family.every(relation => relation.canonicalTex && relation.baseFormula));
    }
    assert.ok(FLEXIBLE_TORSION_RELATIONS.some(relation => relation.id === "eq_base_coupling_design_torque"));
    assert.ok(FLEXIBLE_TORSION_RELATIONS.some(relation => relation.id === "eq_coupling_flex_torsion" && relation.baseFormula === "T_des = k_tc * theta_twist"));
    assert.ok(SLEEVE_COUPLING_RELATIONS.some(relation => relation.id === "eq_coupling_sleeve_polar" && relation.baseFormula.includes("J_muff")));
    assert.ok(SLEEVE_COUPLING_RELATIONS.some(relation => relation.id === "eq_coupling_sleeve_stress" && relation.baseFormula.includes("tau_muff")));
});

import test from "node:test";
import assert from "node:assert/strict";
import { DIMENSIONS } from "../src/core/dimensions.js";
import { COUPLING_BASE_VARS } from "../src/topics/machine_design/couplings/common/schema.js";
import { BUSHED_PIN_COUPLING_VARS_DB } from "../src/topics/machine_design/couplings/flexible/bushed_pin_coupling/schema.js";
import { FLANGE_COUPLING_VARS_DB } from "../src/topics/machine_design/couplings/rigid/flange_coupling/schema.js";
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
  assert.equal(SHAFT_KEYS_VARS_DB.tau_key.dimension, DIMENSIONS.STRESS);
  assert.ok(Object.isFrozen(SHAFT_KEYS_VARS_DB));
});

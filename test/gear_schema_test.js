import test from "node:test";
import assert from "node:assert/strict";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { BEVEL_GEAR_VARS_DB } from "../src/topics/machine_design/bevel_gears/schema.js";
import { HELICAL_VARS_DB } from "../src/topics/machine_design/helical_gears/schema.js";
import { GEAR_VARS_DB } from "../src/topics/machine_design/spur_gears/schema.js";
import { BASE_GEAR_VARS } from "../src/topics/machine_design/common/gear_base_schema.js";
test("bevel gear schema preserves distinct cone, angle, and tooth-load dimensions", () => {
    assert.equal(BEVEL_GEAR_VARS_DB.T_1.dimension, DIMENSIONS.COUNT);
    assert.equal(BEVEL_GEAR_VARS_DB.m.dimension, DIMENSIONS.LENGTH);
    assert.equal(BEVEL_GEAR_VARS_DB.Sigma.dimension, DIMENSIONS.ANGLE);
    assert.equal(BEVEL_GEAR_VARS_DB.W_t.dimension, DIMENSIONS.FORCE);
    assert.ok(Object.isFrozen(BEVEL_GEAR_VARS_DB));
});
test("helical and spur schemas extend the shared gear quantity definitions by identity", () => {
    for (const schema of [HELICAL_VARS_DB, GEAR_VARS_DB]) {
        assert.equal(schema.T_1, BASE_GEAR_VARS.T_1);
        assert.equal(schema.T_2, BASE_GEAR_VARS.T_2);
        assert.equal(schema.D_P1, BASE_GEAR_VARS.D_P1);
        assert.equal(schema.P_d, BASE_GEAR_VARS.P_d);
        assert.ok(Object.isFrozen(schema));
    }
    assert.equal(HELICAL_VARS_DB.psi.dimension, DIMENSIONS.ANGLE);
    assert.equal(HELICAL_VARS_DB.m_n.dimension, DIMENSIONS.LENGTH);
    assert.equal(GEAR_VARS_DB.a.dimension, DIMENSIONS.LENGTH);
    assert.equal(GEAR_VARS_DB.N_sf.dimension, DIMENSIONS.DIMENSIONLESS);
});

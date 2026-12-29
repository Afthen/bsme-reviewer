import test from "node:test";
import assert from "node:assert/strict";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { PRESSURE_VESSEL_BASE_VARS } from "../src/topics/machine_design/common/pressure_vessel_base_schema.js";
import { THIN_WALLED_CYLINDERS_VARS_DB } from "../src/topics/machine_design/pressure_vessels/thin_walled_cylinders/schema.js";
import { THICK_WALLED_CYLINDERS_VARS_DB } from "../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/schema.js";
import { THIN_WALLED_SPHERES_VARS_DB } from "../src/topics/machine_design/pressure_vessels/thin_walled_spheres/schema.js";
test("pressure-vessel base variables preserve dimensional semantics and explicit domains", () => {
    assert.equal(PRESSURE_VESSEL_BASE_VARS.p_i.dimension, DIMENSIONS.PRESSURE);
    assert.equal(PRESSURE_VESSEL_BASE_VARS.p_i.unit, "MPa");
    assert.equal(PRESSURE_VESSEL_BASE_VARS.D_i.dimension, DIMENSIONS.LENGTH);
    assert.deepEqual(PRESSURE_VESSEL_BASE_VARS.D_i.domain, { min: 0, minInclusive: false });
    assert.deepEqual(PRESSURE_VESSEL_BASE_VARS.c_a.domain, { min: 0, minInclusive: true });
    assert.equal(PRESSURE_VESSEL_BASE_VARS.sigma_h.dimension, DIMENSIONS.STRESS);
    assert.ok(Object.isFrozen(PRESSURE_VESSEL_BASE_VARS));
});
test("thin-walled cylinder schema reuses canonical pressure-vessel and stress definitions", () => {
    for (const key of ["D_i", "D_o", "D_m", "r_i", "r_o", "t", "L", "c_a", "t_nom", "p_i", "sigma_h", "sigma_L"]) {
        assert.equal(THIN_WALLED_CYLINDERS_VARS_DB[key], PRESSURE_VESSEL_BASE_VARS[key]);
    }
    assert.equal(THIN_WALLED_CYLINDERS_VARS_DB.E.unit, "GPa");
    assert.equal(THIN_WALLED_CYLINDERS_VARS_DB.nu.dimension, DIMENSIONS.DIMENSIONLESS);
    assert.equal(THIN_WALLED_CYLINDERS_VARS_DB.sigma_allow.dimension, DIMENSIONS.STRESS);
    assert.ok(Object.isFrozen(THIN_WALLED_CYLINDERS_VARS_DB));
});
test("thick-cylinder and thin-sphere schemas retain canonical base-variable identity", () => {
    for (const schema of [THICK_WALLED_CYLINDERS_VARS_DB, THIN_WALLED_SPHERES_VARS_DB]) {
        assert.equal(schema.D_i, PRESSURE_VESSEL_BASE_VARS.D_i);
        assert.equal(schema.D_o, PRESSURE_VESSEL_BASE_VARS.D_o);
        assert.equal(schema.p_i, PRESSURE_VESSEL_BASE_VARS.p_i);
        assert.equal(schema.E.unit, "GPa");
        assert.equal(schema.nu.dimension, DIMENSIONS.DIMENSIONLESS);
        assert.ok(Object.isFrozen(schema));
    }
    assert.equal(THICK_WALLED_CYLINDERS_VARS_DB.sigma_t_i.dimension, DIMENSIONS.STRESS);
    assert.equal(THIN_WALLED_SPHERES_VARS_DB.F_sep.dimension, DIMENSIONS.FORCE);
});

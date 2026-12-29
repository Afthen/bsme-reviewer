import test from "node:test";
import assert from "node:assert/strict";
import { THIN_WALLED_CYLINDERS_RELATIONS } from "../src/topics/machine_design/pressure_vessels/thin_walled_cylinders/relations.js";
import { THICK_WALLED_CYLINDERS_RELATIONS } from "../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/relations.js";
test("thin-walled cylinder relations preserve compiled geometry, membrane, and deformation equations", () => {
    assert.ok(THIN_WALLED_CYLINDERS_RELATIONS.length >= 10);
    const hoop = THIN_WALLED_CYLINDERS_RELATIONS.find(relation => relation.id === "eq_pv_cyl_sigma_h");
    const longitudinal = THIN_WALLED_CYLINDERS_RELATIONS.find(relation => relation.id === "eq_pv_cyl_sigma_L");
    assert.equal(hoop?.baseFormula, "sigma_h = (p_i * r_i) / t");
    assert.equal(longitudinal?.baseFormula, "sigma_L = (p_i * r_i) / (2 * t)");
    assert.ok(THIN_WALLED_CYLINDERS_RELATIONS.every(relation => relation.canonicalTex && relation.baseFormula));
});
test("thick-walled cylinder relations preserve Lamé stress equations and explicit radial-stress convention", () => {
    assert.ok(THICK_WALLED_CYLINDERS_RELATIONS.length >= 8);
    const inner = THICK_WALLED_CYLINDERS_RELATIONS.find(relation => relation.id === "eq_pv_thk_sigma_t_i");
    const outer = THICK_WALLED_CYLINDERS_RELATIONS.find(relation => relation.id === "eq_pv_thk_sigma_t_o");
    assert.ok(inner?.baseFormula.includes("sigma_t_i"));
    assert.ok(outer?.baseFormula.includes("sigma_t_o"));
    assert.ok(THICK_WALLED_CYLINDERS_RELATIONS.every(relation => relation.canonicalTex && relation.baseFormula));
});

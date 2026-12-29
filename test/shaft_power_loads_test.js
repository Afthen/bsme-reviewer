import test from "node:test";
import assert from "node:assert/strict";
import { createShaftPowerLoadsSystem } from "../src/topics/machine_design/shafting/power_and_loads/system.js";
test("shaft power-and-loads generator closes orthogonal support reactions in SI and US", () => {
    for (const sys of ["SI", "US"]) {
        const system = createShaftPowerLoadsSystem({ sys });
        assert.equal(system.sys, sys);
        assert.ok(system.P_out > 0 && system.P_loss > 0 && system.T > 0);
        assert.ok(system.R_Av > 0 && system.R_Bv > 0 && system.R_Ah > 0 && system.R_Bh > 0);
        const forceTolerance = Math.max(1e-8, Math.abs(system.W_t) * 1e-12);
        assert.ok(Math.abs(system.R_Av + system.R_Bv - system.W_t) <= forceTolerance);
        assert.ok(Math.abs(system.R_Ah + system.R_Bh - system.W_r - system.F_b) <= Math.max(1e-8, Math.abs(system.W_r + system.F_b) * 1e-12));
        assert.ok(Math.abs(system.M_1 - Math.hypot(system.M_v1, system.M_h1)) <= Math.max(1e-8, system.M_1 * 1e-12));
        assert.ok(Math.abs(system.M_2 - Math.hypot(system.M_v2, system.M_h2)) <= Math.max(1e-8, system.M_2 * 1e-12));
    }
    assert.throws(() => createShaftPowerLoadsSystem({ sys: "CGS" }), RangeError);
});

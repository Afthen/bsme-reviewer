import test from "node:test";
import assert from "node:assert/strict";
import { createTorsionSystem } from "../src/topics/machine_design/stress/torsion/system.js";
test("torsion system closes parallel torque equilibrium in SI and US and rejects unsupported units", () => {
    for (const sys of ["SI", "US"]) {
        const system = createTorsionSystem({ sys });
        assert.equal(system.sys, sys);
        assert.ok(Number.isFinite(system.k_teq) && system.k_teq > 0);
        assert.ok(Number.isFinite(system.theta) && system.theta > 0);
        assert.ok(Number.isFinite(system.tau_1) && system.tau_1 > 0);
        assert.ok(Number.isFinite(system.tau_2) && system.tau_2 > 0);
        assert.ok(Math.abs(system.T_1 + system.T_2 - system.T_0) <= Math.max(1e-9, Math.abs(system.T_0) * 1e-12));
        assert.ok(Math.abs(system.k_teq - system.k_t1 - system.k_t2) <= Math.max(1e-9, Math.abs(system.k_teq) * 1e-12));
    }
    assert.throws(() => createTorsionSystem({ sys: "CGS" }), RangeError);
});

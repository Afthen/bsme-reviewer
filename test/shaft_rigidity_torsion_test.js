import test from "node:test";
import assert from "node:assert/strict";
import { createShaftRigidityTorsionSystem } from "../src/topics/machine_design/shafting/rigidity_torsion/system.js";
test("stepped-shaft torsional rigidity closes segment twist and sizing identities in SI and US", () => {
    for (const sys of ["SI", "US"]) {
        for (const application of ["main", "line", "short"]) {
            const system = createShaftRigidityTorsionSystem({ sys, application });
            assert.equal(system.sys, sys);
            assert.equal(system.shaft_application, application);
            assert.ok(system.theta_tot > 0 && system.k_t > 0);
            assert.ok(system.d_eq > 0 && system.d_rig_T > 0 && system.d_str_T > 0);
            assert.ok(Math.abs(system.theta_tot - system.theta_1 - system.theta_2 - system.theta_3) <= Math.max(1e-12, system.theta_tot * 1e-12));
            assert.ok(Math.abs(system.k_t - system.T / system.theta_tot) <= Math.max(1e-9, system.k_t * 1e-12));
            assert.ok(Math.abs(system.n_theta - system.theta_allow / system.theta_tot) <= Math.max(1e-12, system.n_theta * 1e-12));
        }
    }
    assert.throws(() => createShaftRigidityTorsionSystem({ sys: "CGS" }), RangeError);
    assert.throws(() => createShaftRigidityTorsionSystem({ application: "industrial" }), RangeError);
});

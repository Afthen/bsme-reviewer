import test from "node:test";
import assert from "node:assert/strict";
import { solveDAG } from "../src/core/knowledge/graph_solver.js";
import { PhysicalDomainError, validateRelationConstraints, validateTopicConstraints } from "../src/core/physics/physical_constraints.js";
import { thinWalledCylindersTopic } from "../src/topics/machine_design/pressure_vessels/thin_walled_cylinders/index.js";
import { thinWalledSpheresTopic } from "../src/topics/machine_design/pressure_vessels/thin_walled_spheres/index.js";
const topics = [thinWalledCylindersTopic, thinWalledSpheresTopic];
const state = (t, ri, units = {}) => ({ t, r_i: ri, p_i: 1, _u: { t: units.t || "mm", r_i: units.r_i || "mm", p_i: "MPa" } });
test("cylindrical and spherical membrane topics reject t/r_i at or above 0.1", () => {
    for (const topic of topics) {
        assert.equal(topic.constraints.length, 1);
        assert.deepEqual(topic.constraints[0], { left: "t", operator: "<", rightVariable: "r_i", rightFactor: 0.1 });
        assert.equal(validateTopicConstraints(state(9.999, 100), topic, topic.varsDb), true, topic.id + " just inside");
        assert.throws(() => validateTopicConstraints(state(10, 100), topic, topic.varsDb), PhysicalDomainError, topic.id + " equality boundary");
        assert.throws(() => validateTopicConstraints(state(10.001, 100), topic, topic.varsDb), PhysicalDomainError, topic.id + " outside boundary");
    }
});
test("thin-wall ratio is unit invariant for mixed-unit inputs", () => {
    for (const topic of topics) {
        const valid = state(0.25, 64, { t: "in", r_i: "mm" });
        const boundary = state(0.25, 63.5, { t: "in", r_i: "mm" });
        assert.equal(validateTopicConstraints(valid, topic, topic.varsDb), true, topic.id + " mixed-unit valid ratio");
        assert.throws(() => validateTopicConstraints(boundary, topic, topic.varsDb), PhysicalDomainError, topic.id + " mixed-unit equality boundary");
    }
});
test("existing SI and US thin-wall examples satisfy the conservative educational criterion", () => {
    for (const topic of topics) {
        for (const sys of ["SI", "US"]) {
            const generated = topic.createSystem({ sys });
            assert.ok(generated.t / generated.r_i < 0.1, topic.id + " " + sys + " ratio");
            assert.equal(validateTopicConstraints(generated, topic, topic.varsDb), true, topic.id + " " + sys + " topic guard");
        }
    }
});
test("membrane stress solver steps carry and enforce the thin-wall applicability guard", () => {
    const cases = [
        { topic: thinWalledCylindersTopic, relationIds: ["eq_pv_cyl_sigma_h", "eq_pv_cyl_sigma_L", "eq_pv_cyl_stress_ratio", "eq_pv_cyl_tau_max_in", "eq_pv_cyl_tau_max", "eq_pv_cyl_delta_D", "eq_pv_cyl_delta_L"], target: "sigma_h" },
        { topic: thinWalledSpheresTopic, relationIds: ["eq_pv_sph_sigma", "eq_pv_sph_tau_max", "eq_pv_sph_delta_D"], target: "sigma_s" }
    ];
    for (const item of cases) {
        for (const relationId of item.relationIds) {
            const guarded = item.topic.equations.find(candidate => candidate.id === relationId);
            assert.ok(guarded?.constraints?.some(constraint => constraint.rightFactor === 0.1), item.topic.id + " relation guard " + relationId);
        }
        const relation = item.topic.equations.find(candidate => candidate.id === item.relationIds[0]);
        const system = item.topic.createSystem({ sys: "SI" });
        const steps = solveDAG(["p_i", "r_i", "t"], system, item.topic.equations, item.topic.varsDb);
        const step = steps.find(candidate => candidate.targetVar === item.target);
        assert.ok(step, item.topic.id + " membrane stress step must remain solvable in-domain");
        assert.deepEqual(step.constraints, relation.constraints, item.topic.id + " solver step preserves applicability metadata");
        const invalid = { ...system, t: system.r_i * 0.1 };
        assert.throws(() => validateRelationConstraints(invalid, step, item.topic.varsDb), PhysicalDomainError, item.topic.id + " invalid solver step");
    }
});

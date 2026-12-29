import test from "node:test";
import assert from "node:assert/strict";
import { shaftKeysTopic } from "../src/topics/machine_design/keys/shaft_keys/index.js";
import { SHAFT_KEYS_RELATIONS } from "../src/topics/machine_design/keys/shaft_keys/relations.js";
import { createShaftKeysSystem } from "../src/topics/machine_design/keys/shaft_keys/system.js";
const close = (actual, expected, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `expected ${actual} to match independent value ${expected}`);
test("shaft-key topic is wired to its typed schema, relation graph and SI/US system", () => {
    assert.equal(shaftKeysTopic.id, "keys_shaft_keys");
    assert.equal(shaftKeysTopic.equations, SHAFT_KEYS_RELATIONS);
    assert.equal(SHAFT_KEYS_RELATIONS.length, 11);
    assert.ok(SHAFT_KEYS_RELATIONS.every(relation => relation.canonicalTex && relation.baseFormula));
    assert.ok(Object.isFrozen(shaftKeysTopic));
    assert.equal(createShaftKeysSystem().sys, "SI");
    assert.equal(createShaftKeysSystem({ sys: "US" }).sys, "US");
});
test("SI sunk-key state independently satisfies force, stress, capacity and length equations", () => {
    const s = createShaftKeysSystem({ sys: "SI" });
    const force = 2 * 600 / 0.04;
    close(s.F_t, force);
    close(s.tau_k, force / (12 * 50));
    close(s.sigma_c, 2 * force / (8 * 50));
    close(s.S_sy, 350 / Math.sqrt(3));
    close(s.T_shear, (s.tau_allow * 12 * 50 * 40 / 2) / 1000);
    close(s.T_crush, (s.sigma_allow * 8 * 50 * 40 / 4) / 1000);
    close(s.L_shear, force / (s.tau_allow * 12));
    close(s.L_crush, 2 * force / (s.sigma_allow * 8));
    close(s.n_shear, s.S_sy / s.tau_k);
    close(s.n_crush, s.S_y / s.sigma_c);
});
test("US sunk-key state independently satisfies inch-pound stress and torque capacities", () => {
    const s = createShaftKeysSystem({ sys: "US" });
    const force = 2 * 5000 / 1.5;
    close(s.F_t, force);
    close(s.tau_k, force / (0.5 * 2));
    close(s.sigma_c, 2 * force / (0.3125 * 2));
    close(s.T_shear, s.tau_allow * 0.5 * 2 * 1.5 / 2);
    close(s.T_crush, s.sigma_allow * 0.3125 * 2 * 1.5 / 4);
});

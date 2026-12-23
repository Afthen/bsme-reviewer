import test from "node:test";
import assert from "node:assert/strict";
import { createThickWalledCylindersSystem } from "../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/system.js";
import { createThinWalledCylindersSystem } from "../src/topics/machine_design/pressure_vessels/thin_walled_cylinders/system.js";

test("thick-walled cylinder SI ground truth independently satisfies Lamé equations", () => {
  const system = createThickWalledCylindersSystem({ sys: "SI" });
  assert.equal(system.sigma_t_i, 100);
  assert.equal(system.sigma_t_o, 40);
  assert.equal(system.sigma_r_i, 60);
  assert.equal(system.sigma_L, 20);
  assert.equal(system.tau_max_i, 80);
  assert.ok(Math.abs(system.u_o - (200 * 40 * 1.7) / (2 * 205000)) < 1e-12);
  assert.equal(system.sys, "SI");
});

test("thin-walled cylinder SI ground truth independently satisfies membrane and deformation equations", () => {
  const system = createThinWalledCylindersSystem({ sys: "SI" });
  assert.equal(system.sigma_h, 150);
  assert.equal(system.sigma_L, 75);
  assert.equal(system.tau_max_in, 37.5);
  assert.equal(system.tau_max, 75);
  assert.ok(Math.abs(system.F_L - (1.8 * Math.PI * 1000 ** 2) / 1000) < 1e-9);
  assert.equal(system.delta_D, 1.275);
  assert.equal(system.delta_L, 0.9);
  assert.ok(Math.abs(system.n_s - (260 / 150)) < 1e-12);
});

test("pressure-vessel systems preserve explicit US projection units", () => {
  const thick = createThickWalledCylindersSystem({ sys: "US" });
  const thin = createThinWalledCylindersSystem({ sys: "US" });
  assert.equal(thick.sys, "US");
  assert.equal(thick._u.sigma_t_i, "psi");
  assert.equal(thick._u.E, "ksi");
  assert.equal(thin.sys, "US");
  assert.equal(thin._u.sigma_h, "psi");
  assert.equal(thin._u.F_L, "kip");
  assert.ok([thick.sigma_t_i, thin.sigma_h, thin.F_L].every(Number.isFinite));
});

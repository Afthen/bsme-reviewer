import test from "node:test";
import assert from "node:assert/strict";
import { createThickWalledCylindersSystem } from "../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/system.js";
import { createThinWalledCylindersSystem } from "../src/topics/machine_design/pressure_vessels/thin_walled_cylinders/system.js";
import { createThinWalledSpheresSystem } from "../src/topics/machine_design/pressure_vessels/thin_walled_spheres/system.js";
import { createAsmeShellsAndHeadsSystem } from "../src/topics/machine_design/pressure_vessels/asme_shells_and_heads/system.js";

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

test("thin-walled spherical-vessel ground truth independently satisfies membrane and expansion equations", () => {
  const system = createThinWalledSpheresSystem({ sys: "SI" });
  assert.equal(system.sigma_s, 75);
  assert.equal(system.tau_max, 37.5);
  assert.ok(Math.abs(system.F_sep - (3 * Math.PI * 600 ** 2) / 1000) < 1e-9);
  assert.ok(Math.abs(system.delta_D - 0.315) < 1e-12);
  assert.ok(Math.abs(system.n_s - (260 / 75)) < 1e-12);
});

test("ASME shell and formed-head system independently satisfies UG-27, UG-32, and UG-34 equations", () => {
  const system = createAsmeShellsAndHeadsSystem({ sys: "SI" });
  const SE = 138 * 0.85;
  const r_i = 600;
  const pressure = 2;
  assert.ok(Math.abs(system.t_cyl_h - (pressure * r_i) / (SE - 0.6 * pressure)) < 1e-12);
  assert.ok(Math.abs(system.t_cyl_L - (pressure * r_i) / (2 * SE + 0.4 * pressure)) < 1e-12);
  assert.ok(Math.abs(system.t_hemi - (pressure * r_i) / (2 * SE - 0.2 * pressure)) < 1e-12);
  assert.ok(Math.abs(system.t_ellip - (pressure * 1200) / (2 * SE - 0.2 * pressure)) < 1e-12);
  assert.ok(Math.abs(system.t_tori - (0.885 * pressure * 1200) / (SE - 0.1 * pressure)) < 1e-12);
  assert.ok(Math.abs(system.t_cone - (pressure * 1200) / (2 * Math.cos(Math.PI / 6) * (SE - 0.6 * pressure))) < 1e-12);
  assert.ok(Math.abs(system.t_flat - 1200 * Math.sqrt((0.33 * pressure) / SE)) < 1e-12);
});

test("spherical and ASME systems retain explicit US output units", () => {
  const sphere = createThinWalledSpheresSystem({ sys: "US" });
  const asme = createAsmeShellsAndHeadsSystem({ sys: "US" });
  assert.equal(sphere.sys, "US");
  assert.equal(sphere._u.sigma_s, "psi");
  assert.equal(sphere._u.F_sep, "kip");
  assert.equal(asme.sys, "US");
  assert.equal(asme._u.P_des, "psi");
  assert.equal(asme._u.t_cyl_h, "in");
  assert.ok([sphere.sigma_s, sphere.F_sep, asme.t_cyl_h, asme.t_flat].every(Number.isFinite));
});

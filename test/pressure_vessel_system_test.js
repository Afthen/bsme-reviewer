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

test("US thick-cylinder fixture independently satisfies Lamé stress and radial-displacement equations", () => {
  const system = createThickWalledCylindersSystem({ sys: "US" });
  const pressurePsi = 10000;
  const innerRadiusIn = 4;
  const outerRadiusIn = 8;
  const elasticModulusPsi = 29500000;
  const poissonRatio = 0.30;
  const yieldStrengthPsi = 65000;
  const denominator = outerRadiusIn ** 2 - innerRadiusIn ** 2;
  const expectedHoopInner = pressurePsi * (outerRadiusIn ** 2 + innerRadiusIn ** 2) / denominator;
  const expectedHoopOuter = 2 * pressurePsi * innerRadiusIn ** 2 / denominator;
  const expectedRadialInner = pressurePsi;
  const expectedLongitudinal = pressurePsi * innerRadiusIn ** 2 / denominator;
  const expectedMaximumShear = (expectedHoopInner + expectedRadialInner) / 2;
  const expectedOuterDisplacement =
    outerRadiusIn * expectedHoopOuter * (2 - poissonRatio) / (2 * elasticModulusPsi);

  assert.equal(system.sys, "US");
  assert.equal(system._u.sigma_t_i, "psi");
  assert.equal(system._u.E, "ksi");
  assert.ok(Math.abs(system.sigma_t_i - expectedHoopInner) < 1e-9);
  assert.ok(Math.abs(system.sigma_t_o - expectedHoopOuter) < 1e-9);
  assert.ok(Math.abs(system.sigma_r_i - expectedRadialInner) < 1e-9);
  assert.ok(Math.abs(system.sigma_L - expectedLongitudinal) < 1e-9);
  assert.ok(Math.abs(system.tau_max_i - expectedMaximumShear) < 1e-9);
  assert.ok(Math.abs(system.u_o - expectedOuterDisplacement) < 1e-12);
  assert.ok(Math.abs(system.delta_D_o - 2 * expectedOuterDisplacement) < 1e-12);
  assert.ok(Math.abs(system.n_s - yieldStrengthPsi / expectedHoopInner) < 1e-12);
});

test("US thin-cylinder fixture independently satisfies membrane, force, and deformation equations", () => {
  const system = createThinWalledCylindersSystem({ sys: "US" });
  const pressurePsi = 300;
  const innerRadiusIn = 36;
  const wallThicknessIn = 0.5;
  const lengthIn = 240;
  const elasticModulusPsi = 29000000;
  const poissonRatio = 0.30;
  const yieldStrengthPsi = 38000;
  const hoopStress = pressurePsi * innerRadiusIn / wallThicknessIn;
  const longitudinalStress = pressurePsi * innerRadiusIn / (2 * wallThicknessIn);
  const expectedForceKip = pressurePsi * Math.PI * innerRadiusIn ** 2 / 1000;
  const expectedDiameterChange =
    72 * (hoopStress - poissonRatio * longitudinalStress) / elasticModulusPsi;
  const expectedLengthChange =
    lengthIn * (longitudinalStress - poissonRatio * hoopStress) / elasticModulusPsi;

  assert.equal(system.sys, "US");
  assert.equal(system._u.sigma_h, "psi");
  assert.equal(system._u.F_L, "kip");
  assert.ok(Math.abs(system.sigma_h - hoopStress) < 1e-9);
  assert.ok(Math.abs(system.sigma_L - longitudinalStress) < 1e-9);
  assert.ok(Math.abs(system.tau_max_in - (hoopStress - longitudinalStress) / 2) < 1e-9);
  assert.ok(Math.abs(system.tau_max - hoopStress / 2) < 1e-9);
  assert.ok(Math.abs(system.F_L - expectedForceKip) < 1e-9);
  assert.ok(Math.abs(system.delta_D - expectedDiameterChange) < 1e-12);
  assert.ok(Math.abs(system.delta_L - expectedLengthChange) < 1e-12);
  assert.ok(Math.abs(system.n_s - yieldStrengthPsi / hoopStress) < 1e-12);
});

test("US spherical-vessel fixture independently satisfies membrane, separation-force, and expansion equations", () => {
  const system = createThinWalledSpheresSystem({ sys: "US" });
  const pressurePsi = 500;
  const innerRadiusIn = 24;
  const wallThicknessIn = 0.5;
  const elasticModulusPsi = 29000000;
  const poissonRatio = 0.30;
  const yieldStrengthPsi = 38000;
  const membraneStress = pressurePsi * innerRadiusIn / (2 * wallThicknessIn);
  const expectedSeparationForceKip = pressurePsi * Math.PI * innerRadiusIn ** 2 / 1000;
  const expectedDiameterChange =
    48 * membraneStress * (1 - poissonRatio) / elasticModulusPsi;

  assert.equal(system.sys, "US");
  assert.equal(system._u.sigma_s, "psi");
  assert.equal(system._u.F_sep, "kip");
  assert.ok(Math.abs(system.sigma_s - membraneStress) < 1e-9);
  assert.ok(Math.abs(system.tau_max - membraneStress / 2) < 1e-9);
  assert.ok(Math.abs(system.F_sep - expectedSeparationForceKip) < 1e-9);
  assert.ok(Math.abs(system.delta_D - expectedDiameterChange) < 1e-12);
  assert.ok(Math.abs(system.n_s - yieldStrengthPsi / membraneStress) < 1e-12);
});

test("US ASME fixture independently satisfies UG-27, UG-32, and UG-34 equations", () => {
  const system = createAsmeShellsAndHeadsSystem({ sys: "US" });
  const designPressurePsi = 300;
  const allowableStressPsi = 20000;
  const weldEfficiency = 0.85;
  const insideDiameterIn = 48;
  const corrosionAllowanceIn = 0.125;
  const coneHalfAngleRadians = Math.PI / 6;
  const flatHeadFactor = 0.33;
  const insideRadiusIn = insideDiameterIn / 2;
  const effectiveAllowableStress = allowableStressPsi * weldEfficiency;

  const expectedCylinderHoop =
    designPressurePsi * insideRadiusIn / (effectiveAllowableStress - 0.6 * designPressurePsi);
  const expectedCylinderLongitudinal =
    designPressurePsi * insideRadiusIn / (2 * effectiveAllowableStress + 0.4 * designPressurePsi);
  const expectedHemispherical =
    designPressurePsi * insideRadiusIn / (2 * effectiveAllowableStress - 0.2 * designPressurePsi);
  const expectedEllipsoidal =
    designPressurePsi * insideDiameterIn / (2 * effectiveAllowableStress - 0.2 * designPressurePsi);
  const expectedTorispherical =
    0.885 * designPressurePsi * insideDiameterIn / (effectiveAllowableStress - 0.1 * designPressurePsi);
  const expectedConical =
    designPressurePsi * insideDiameterIn /
      (2 * Math.cos(coneHalfAngleRadians) * (effectiveAllowableStress - 0.6 * designPressurePsi));
  const expectedFlat =
    insideDiameterIn * Math.sqrt(flatHeadFactor * designPressurePsi / effectiveAllowableStress);

  assert.equal(system.sys, "US");
  assert.equal(system._u.P_des, "psi");
  assert.equal(system._u.t_cyl_h, "in");
  assert.ok(Math.abs(system.t_cyl_h - expectedCylinderHoop) < 1e-12);
  assert.ok(Math.abs(system.t_nom - (expectedCylinderHoop + corrosionAllowanceIn)) < 1e-12);
  assert.ok(Math.abs(system.t_cyl_L - expectedCylinderLongitudinal) < 1e-12);
  assert.ok(Math.abs(system.t_hemi - expectedHemispherical) < 1e-12);
  assert.ok(Math.abs(system.t_ellip - expectedEllipsoidal) < 1e-12);
  assert.ok(Math.abs(system.t_tori - expectedTorispherical) < 1e-12);
  assert.ok(Math.abs(system.t_cone - expectedConical) < 1e-12);
  assert.ok(Math.abs(system.t_flat - expectedFlat) < 1e-12);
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

import test from "node:test";
import assert from "node:assert/strict";
import { createBevelGearSystem } from "../src/topics/machine_design/bevel_gears/system.js";
import { createGroundTruthHelicalSystem } from "../src/topics/machine_design/helical_gears/system.js";
import { createGroundTruthSystem } from "../src/topics/machine_design/spur_gears/system.js";

function sequence(values) {
  let index = 0;
  return () => {
    const value = values[index++];
    assert.notEqual(value, undefined, "deterministic fixture RNG exhausted");
    return value;
  };
}

function close(actual, expected, label, tolerance = 1e-10) {
  assert.ok(Number.isFinite(actual), label + " must be finite");
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)),
    label + ": expected " + expected + ", received " + actual);
}

test("spur gear fixed-input oracle independently checks pitch geometry, speed, torque, and tooth loads", () => {
  // Independent SI design inputs: 20/60 teeth, module 3 mm, 1200 rpm,
  // 25 kW, and 20-degree pressure angle.
  const f = Object.freeze({ T1: 20, T2: 60, moduleMm: 3, rpm: 1200, powerW: 25000, phiDeg: 20 });
  const s = createGroundTruthSystem({ sys: "SI", rng: sequence([0.2, 0.2, 0.6, 0.35, 0.55, 0.55]) });
  const phi = f.phiDeg * Math.PI / 180;
  const d1m = f.T1 * f.moduleMm / 1000;
  const d2m = f.T2 * f.moduleMm / 1000;
  const omega = f.rpm * 2 * Math.PI / 60;
  const pitchVelocity = Math.PI * d1m * f.rpm / 60;
  const tangentialLoad = f.powerW / pitchVelocity;
  close(s.T_1, f.T1, "spur pinion tooth count");
  close(s.T_2, f.T2, "spur gear tooth count");
  close(s.VR, f.T2 / f.T1, "spur speed ratio");
  close(s.D_P1, d1m * 1000, "spur pinion pitch diameter");
  close(s.D_P2, d2m * 1000, "spur gear pitch diameter");
  close(s.C, (d1m + d2m) * 500, "spur center distance");
  close(s.n_2, f.rpm * f.T1 / f.T2, "spur output speed");
  close(s.V_m, d1m / 2 * omega, "spur pitch-line velocity");
  close(s.W_t, tangentialLoad, "spur tangential tooth load");
  close(s.M_t, tangentialLoad * d1m / 2, "spur pinion torque");
  close(s.W_r, tangentialLoad * Math.tan(phi), "spur radial tooth load");
  close(s.W, tangentialLoad / Math.cos(phi), "spur resultant normal load");
});

test("helical gear fixed-input oracle independently checks normal/transverse geometry and 3D loads", () => {
  // Independent SI design inputs: 19/48 teeth, 2.5 mm normal module,
  // 15-degree helix, 20-degree normal pressure angle, 1200 rpm, and 15 kW.
  const f = Object.freeze({
    T1: 19, T2: 48, normalModuleMm: 2.5, helixDeg: 15,
    normalPressureAngleDeg: 20, rpm: 1200, powerW: 15000
  });
  const s = createGroundTruthHelicalSystem({ sys: "SI", rng: sequence([0, 0.3, 0.3, 0.5, 0.3]) });
  const psi = f.helixDeg * Math.PI / 180;
  const phiN = f.normalPressureAngleDeg * Math.PI / 180;
  const transverseModule = f.normalModuleMm / Math.cos(psi);
  const d1 = f.T1 * transverseModule;
  const d2 = f.T2 * transverseModule;
  const centerDistance = f.normalModuleMm * (f.T1 + f.T2) / (2 * Math.cos(psi));
  const pitchVelocity = (d1 / 2000) * (f.rpm * 2 * Math.PI / 60);
  const tangentialLoad = f.powerW / pitchVelocity;
  const tanPhi = Math.tan(phiN) / Math.cos(psi);
  const axialLoad = tangentialLoad * Math.tan(psi);
  const radialLoad = tangentialLoad * tanPhi;
  close(s.T_1, f.T1, "helical pinion tooth count");
  close(s.T_2, f.T2, "helical gear tooth count");
  close(s.T_v, f.T1 / Math.cos(psi) ** 3, "helical formative tooth count");
  close(s.VR, f.T2 / f.T1, "helical speed ratio");
  close(s.m_n, f.normalModuleMm, "helical normal module");
  close(s.m, transverseModule, "helical transverse module");
  close(s.D_P1, d1, "helical pinion pitch diameter");
  close(s.D_P2, d2, "helical gear pitch diameter");
  close(s.C, centerDistance, "helical center distance");
  close(s.n_2, f.rpm * f.T1 / f.T2, "helical output speed");
  close(s.V_m, pitchVelocity, "helical pitch-line velocity");
  close(s.W_t, tangentialLoad, "helical tangential tooth load");
  close(s.M_t, tangentialLoad * d1 / 2000, "helical pinion torque");
  close(s.F_a, axialLoad, "helical axial thrust");
  close(s.W_r, radialLoad, "helical radial tooth load");
  close(s.W, Math.sqrt(tangentialLoad ** 2 + radialLoad ** 2 + axialLoad ** 2), "helical 3D resultant tooth load");
});

test("bevel gear fixed-input oracle independently checks right-angle pitch cones and load resolution", () => {
  // Independent SI design inputs: 22/55 teeth, module 3 mm, 1200 rpm,
  // 100 N*m pinion torque, 20-degree pressure angle, and 90-degree shaft angle.
  const f = Object.freeze({ T1: 22, T2: 55, moduleMm: 3, rpm: 1200, torqueNm: 100, phiDeg: 20, shaftAngleDeg: 90 });
  const s = createBevelGearSystem({ sys: "SI", rng: sequence([0.31, 0.31, 0.41, 0.41, 0.41]) });
  const delta1 = Math.atan(f.T1 / f.T2);
  const delta2 = f.shaftAngleDeg * Math.PI / 180 - delta1;
  const d1 = f.moduleMm * f.T1;
  const d2 = f.moduleMm * f.T2;
  const coneDistance = d1 / (2 * Math.sin(delta1));
  const faceWidth = Math.min(coneDistance / 4, 8 * f.moduleMm);
  const meanD1 = (d1 - faceWidth * Math.sin(delta1)) / 1000;
  const meanD2 = (d2 - faceWidth * Math.sin(delta2)) / 1000;
  const tangentialLoad = 2 * f.torqueNm / meanD1;
  const phi = f.phiDeg * Math.PI / 180;
  close(s.T_1, f.T1, "bevel pinion tooth count");
  close(s.T_2, f.T2, "bevel gear tooth count");
  close(s.VR, f.T2 / f.T1, "bevel speed ratio");
  close(s.n_2, f.rpm * f.T1 / f.T2, "bevel output speed");
  close(s.delta1, delta1 * 180 / Math.PI, "bevel pinion pitch-cone angle");
  close(s.delta2, delta2 * 180 / Math.PI, "bevel gear pitch-cone angle");
  close(s.D_P1, d1, "bevel pinion outer pitch diameter");
  close(s.D_P2, d2, "bevel gear outer pitch diameter");
  close(s.R, coneDistance, "bevel outer cone distance");
  close(s.b, faceWidth, "bevel face-width bound");
  close(s.D_m1, meanD1, "bevel pinion mean pitch diameter");
  close(s.D_m2, meanD2, "bevel gear mean pitch diameter");
  close(s.W_t, tangentialLoad, "bevel tangential tooth load");
  close(s.W_r, tangentialLoad * Math.tan(phi) * Math.cos(delta1), "bevel radial tooth load");
  close(s.W_a, tangentialLoad * Math.tan(phi) * Math.sin(delta1), "bevel axial thrust");
});

import { test } from "node:test";
import assert from "node:assert/strict";

import { loadTopic } from "../src/topics/index.js";
import { convertUnitValue, evaluatePhysicalAST } from "../src/cas/units/index.js";
import { parseMathAST } from "../src/cas/ast.js";

function closeWithin(actual, expected, tolerance, label) {
  assert.ok(
    Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${label}: expected ${expected} ± ${tolerance}, received ${actual}`
  );
}

function close(actual, expected, label) {
  closeWithin(actual, expected, Math.max(1e-9, Math.abs(expected) * 1e-8), label);
}

function inUnit(system, key, unit) {
  return convertUnitValue(system[key], system._u[key], unit);
}

function evaluateRelation(topic, relationId, target, state) {
  const relation = topic.equations.find(item => item.id === relationId);
  assert.ok(relation, `missing compiled torsional relation ${relationId}`);
  const rhs = relation.baseFormula.split("=")[1]?.trim();
  assert.ok(rhs, `malformed compiled torsional relation ${relationId}`);
  const result = evaluatePhysicalAST(parseMathAST(rhs), state, target, topic.varsDb);
  assert.ok(Number.isFinite(result.value), `${relationId} must evaluate to a finite value`);
  assert.equal(result.dimensionalAudit?.status, "consistent",
    `${relationId} dimensional contract must be consistent`);
  return result.value;
}

test("NPTEL Theory & Practice of Rotor Dynamics Example 6.3 validates equivalent-shaft torsional relations", async () => {
  const topic = await loadTopic("shafting_torsional_vibration");
  assert.ok(topic, "two-rotor torsional-vibration topic must be registered");

  // Prof. Rajiv Tiwari, IIT Guwahati, NPTEL, Theory & Practice of Rotor Dynamics,
  // Module 6, Lecture 1, §6.3, Example 6.3, Figs. 6.9–6.11.
  // Source pages:
  // https://archive.nptel.ac.in/content/storage2/courses/112103024/module6/lec1/9.html
  // https://archive.nptel.ac.in/content/storage2/courses/112103024/module6/lec1/10.html
  // https://archive.nptel.ac.in/content/storage2/courses/112103024/module6/lec1/11.html
  // Three massless shaft segments in series; two rigid rotors with lumped inertias;
  // elastic torsion, free-free torsional boundary conditions, and no damping.
  const lengths = [0.5, 0.3, 0.2]; // m
  const diameters = [0.015, 0.012, 0.010]; // m
  const G = 0.8e11; // Pa
  const I_m1 = 0.015; // kg*m^2
  const I_m2 = 0.010; // kg*m^2

  // Independent source reconstruction: circular polar area moments and each
  // segment's torsional stiffness, then series compliance and reduced inertia.
  const J = diameters.map(d => Math.PI * d ** 4 / 32);
  const kSegments = J.map((j, i) => G * j / lengths[i]);
  const k_teq = 1 / kSegments.reduce((sum, k) => sum + 1 / k, 0);
  const I_eq = 1 / (1 / I_m1 + 1 / I_m2);
  const omega_nt = Math.sqrt(k_teq / I_eq);

  // NPTEL refers its equivalent shaft to the 10-mm segment (segment 3).
  const L_eq = lengths.reduce((sum, length, i) => sum + length * J[2] / J[i], 0);
  const L_n1 = L_eq * I_m2 / (I_m1 + I_m2);
  const L_n2 = L_eq * I_m1 / (I_m1 + I_m2);

  closeWithin(kSegments[0], 795.20, 0.10, "NPTEL segment-1 torsional stiffness");
  closeWithin(kSegments[1], 542.93, 0.10, "NPTEL segment-2 torsional stiffness");
  closeWithin(kSegments[2], 392.80, 0.12, "NPTEL segment-3 torsional stiffness");
  closeWithin(k_teq, 177.14, 0.05, "NPTEL series equivalent torsional stiffness");
  closeWithin(L_eq, 0.4435, 0.0001, "NPTEL equivalent shaft length");
  closeWithin(omega_nt, 171.82, 0.02, "NPTEL torsional natural angular frequency");
  closeWithin(L_n1, 0.1775, 0.0002, "NPTEL equivalent node distance from rotor 1");
  closeWithin(L_n2, 0.2660, 0.0001, "NPTEL equivalent node distance from rotor 2");

  // The source maps the equivalent coordinate back into segment 2: a=0.163 m
  // from its left end and b=0.137 m from its right end. This topic deliberately
  // reports equivalent-shaft coordinates only; it does not expose that mapping.
  const equivalentLengths = lengths.map((length, i) => length * J[2] / J[i]);
  assert.ok(L_n1 > equivalentLengths[0] &&
    L_n1 < equivalentLengths[0] + equivalentLengths[1],
    "the source nodal plane must lie within the middle stepped segment");
  const a = (L_n1 - equivalentLengths[0]) * lengths[1] / equivalentLengths[1];
  const b = lengths[1] - a;
  closeWithin(a, 0.163, 0.0001, "NPTEL physical offset from middle-segment left end");
  closeWithin(b, 0.137, 0.0001, "NPTEL physical offset from middle-segment right end");

  const f_nt = omega_nt / (2 * Math.PI);
  const n_ct = 60 * f_nt;
  const state = {
    k_teq, I_eq, omega_nt, f_nt, n_ct, L_eq, L_n1, L_n2, I_m1, I_m2,
    _u: {
      k_teq: "N-m/rad", I_eq: "kg*m^2",
      omega_nt: "rad/s", f_nt: "Hz", n_ct: "rpm",
      L_eq: "m", L_n1: "m", L_n2: "m",
      I_m1: "kg*m^2", I_m2: "kg*m^2"
    }
  };

  close(evaluateRelation(topic, "eq_shaft_tv_omegant", "omega_nt", state),
    omega_nt, "compiled torsional angular frequency");
  close(evaluateRelation(topic, "eq_shaft_tv_fnt", "f_nt", state),
    f_nt, "compiled rad/s-to-Hz conversion");
  close(evaluateRelation(topic, "eq_shaft_tv_nct", "n_ct", state),
    n_ct, "compiled Hz-to-rpm conversion");
  close(evaluateRelation(topic, "eq_shaft_tv_node_sum", "L_eq", state),
    L_eq, "compiled equivalent nodal span partition");
  closeWithin(L_n1 * I_m1, L_n2 * I_m2, 1e-12,
    "compiled equivalent-shaft nodal inertia balance");
});

test("torsional generator partitions the equivalent shaft, preserves SI/US parity, and keeps physical length distinct", async () => {
  const topic = await loadTopic("shafting_torsional_vibration");
  const si = topic.createSystem({ sys: "SI" });
  const us = topic.createSystem({ sys: "US" });

  for (const key of ["L_tot", "L_eq", "L_n1", "L_n2"]) {
    close(inUnit(si, key, "mm"), inUnit(us, key, "mm"),
      key + " SI/US length parity");
  }
  for (const key of ["I_m1", "I_m2", "I_eq"]) {
    close(inUnit(si, key, "kg*m^2"), inUnit(us, key, "kg*m^2"),
      key + " SI/US inertia parity");
  }
  for (const key of ["k_teq"]) {
    close(inUnit(si, key, "N-m/rad"), inUnit(us, key, "N-m/rad"),
      key + " SI/US stiffness parity");
  }
  for (const key of ["omega_nt", "f_nt", "n_ct"]) {
    close(si[key], us[key], key + " SI/US frequency parity");
  }

  close(si.L_n1 + si.L_n2, si.L_eq,
    "SI equivalent node distances partition L_eq");
  close(us.L_n1 + us.L_n2, us.L_eq,
    "US equivalent node distances partition L_eq");
  assert.ok(Math.abs(si.L_eq - si.L_tot) > 1e-6,
    "SI equivalent shaft length must remain distinct from physical shaft length");
  assert.ok(Math.abs(us.L_eq - us.L_tot) > 1e-6,
    "US equivalent shaft length must remain distinct from physical shaft length");
  close(si.L_n1 * si.I_m1, si.L_n2 * si.I_m2,
    "SI equivalent-shaft nodal inertia balance");
  close(us.L_n1 * us.I_m1, us.L_n2 * us.I_m2,
    "US equivalent-shaft nodal inertia balance");
  close(si.omega_nt, Math.sqrt(si.k_teq / si.I_eq),
    "SI natural frequency from equivalent stiffness and inertia");
  close(us.omega_nt, Math.sqrt(inUnit(us, "k_teq", "N-m/rad") /
    inUnit(us, "I_eq", "kg*m^2")),
    "US natural frequency from equivalent stiffness and inertia");
  assert.equal(topic.varsDb.L_n1.name, "Equivalent-Shaft Node Distance from Rotor 1");
  assert.equal(topic.varsDb.L_n2.name, "Equivalent-Shaft Node Distance from Rotor 2");
});

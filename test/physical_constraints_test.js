import test from "node:test";
import assert from "node:assert/strict";

import { inspectPhysicalDomain, validatePhysicalState, validateRelationConstraints, validateTopicConstraints, PhysicalDomainError } from "../src/core/physical_constraints.js";
import { SHAFT_RIGIDITY_DEFLECTION_VARS_DB } from "../src/topics/machine_design/shafting/rigidity_deflection/schema.js";
import { SHAFT_RIGIDITY_DEFLECTION_RELATIONS } from "../src/topics/machine_design/shafting/rigidity_deflection/relations.js";
import { solveDAG } from "../src/core/graph_solver.js";
import { shaftRigidityDeflectionTopic } from "../src/topics/machine_design/shafting/rigidity_deflection/index.js";
import { generateProblem } from "../src/core/problem_gen.js";

const spanRelation = SHAFT_RIGIDITY_DEFLECTION_RELATIONS.find(
  relation => relation.id === "eq_shaft_rdef_span"
);

test("bearing-span variables declare strictly positive physical domains", () => {
  for (const key of ["L", "a", "b"]) {
    assert.deepEqual(SHAFT_RIGIDITY_DEFLECTION_VARS_DB[key].domain, {
      min: 0,
      minInclusive: false
    });
  }
});

test("domain bounds are checked in canonical units when givens use sampled units", () => {
  const state = {
    L: 600,
    a: 360,
    b: 23.9747,
    _u: { L: "mm", a: "mm", b: "cm" }
  };
  assert.equal(validatePhysicalState(state, SHAFT_RIGIDITY_DEFLECTION_VARS_DB, ["L", "a", "b"]), true);

  const invalid = { ...state, a: -1797.47 };
  assert.throws(
    () => validatePhysicalState(invalid, SHAFT_RIGIDITY_DEFLECTION_VARS_DB, ["L", "a", "b"]),
    error => error instanceof PhysicalDomainError &&
      error.details.variable === "a" &&
      error.details.reason === "below-minimum"
  );
});

test("the reported L=600 mm, b=239.747 cm configuration is rejected", () => {
  const invalidState = {
    L: 600,
    a: -1797.47,
    b: 239.747,
    _u: { L: "mm", a: "mm", b: "cm" }
  };
  assert.throws(
    () => validatePhysicalState(invalidState, SHAFT_RIGIDITY_DEFLECTION_VARS_DB, ["L", "a", "b"]),
    /Physical domain violation for a/
  );
  assert.throws(
    () => validateRelationConstraints(invalidState, spanRelation, SHAFT_RIGIDITY_DEFLECTION_VARS_DB),
    /violates the physical domain of a/
  );
});

test("bearing-span constraints survive relation compilation and enter solver steps", () => {
  assert.equal(spanRelation.constraints.length, 5);
  const state = {
    L: 600,
    a: -1797.47,
    b: 2397.47,
    _u: { L: "mm", a: "mm", b: "mm" }
  };
  const steps = solveDAG(["L", "b"], state, SHAFT_RIGIDITY_DEFLECTION_RELATIONS, SHAFT_RIGIDITY_DEFLECTION_VARS_DB);
  const step = steps.find(item => item.targetVar === "a");
  assert.ok(step, "span partition must solve for a");
  assert.equal(step.constraints.length, 5);
  assert.throws(
    () => validateRelationConstraints(state, step, SHAFT_RIGIDITY_DEFLECTION_VARS_DB),
    PhysicalDomainError
  );
});

test("problem generation rejects impossible bearing geometry before exposing a negative span", () => {
  const validSource = shaftRigidityDeflectionTopic.createSystem({ sys: "SI" });
  const invalidTopic = {
    ...shaftRigidityDeflectionTopic,
    createSystem: () => ({
      ...validSource,
      L: 600,
      a: 100,
      b: 2397.47,
      _u: { ...validSource._u, L: "mm", a: "mm", b: "mm" }
    })
  };

  assert.throws(
    () => generateProblem(invalidTopic, () => 0, { mode: "SI" }),
    error => error instanceof PhysicalDomainError &&
      error.details.left === "b" &&
      error.details.operator === "<" &&
      error.details.rightVariable === "L"
  );
});

test("domain inspection rejects non-finite values and respects inclusive bounds", () => {
  const meta = { unit: "mm", domain: { min: 0, minInclusive: true } };
  assert.equal(inspectPhysicalDomain(0, meta, "mm"), null);
  assert.equal(inspectPhysicalDomain(-0.001, meta, "mm").reason, "below-minimum");
  assert.equal(inspectPhysicalDomain(Infinity, meta, "mm").reason, "not-finite");
});

test("shared mechanics schemas enforce positive material properties and section geometry", async () => {
  const { STRESS_BASE_VARS } = await import("../src/topics/machine_design/common/stress_base_schema.js");
  for (const key of ["A", "E", "G", "I", "J", "c", "Z", "S_y", "S_ut", "S_e", "sigma_allow", "n_s"]) {
    assert.ok(STRESS_BASE_VARS[key].domain, `${key} must declare its physical domain`);
    assert.equal(STRESS_BASE_VARS[key].domain.minInclusive, false);
  }
  assert.equal(inspectPhysicalDomain(-1, STRESS_BASE_VARS.E, "GPa").reason, "below-minimum");
  assert.equal(inspectPhysicalDomain(0.3, STRESS_BASE_VARS.nu, "dimless"), null);
  assert.equal(inspectPhysicalDomain(0.5, STRESS_BASE_VARS.nu, "dimless").reason, "above-maximum");
});

test("shared gear and vessel schemas reject nonphysical dimensions and tooth counts", async () => {
  const { BASE_GEAR_VARS } = await import("../src/topics/machine_design/common/gear_base_schema.js");
  const { PRESSURE_VESSEL_BASE_VARS } = await import("../src/topics/machine_design/common/pressure_vessel_base_schema.js");
  assert.equal(inspectPhysicalDomain(24, BASE_GEAR_VARS.T_1, "teeth"), null);
  assert.equal(inspectPhysicalDomain(24.5, BASE_GEAR_VARS.T_1, "teeth").reason, "must-be-integer");
  assert.equal(inspectPhysicalDomain(0, PRESSURE_VESSEL_BASE_VARS.t, "mm").reason, "below-minimum");
  assert.equal(inspectPhysicalDomain(0, PRESSURE_VESSEL_BASE_VARS.c_a, "mm"), null);
});

test("psychrometric domains reject impossible absolute temperatures and negative humidity ratios", async () => {
  const { HVAC_BASE_VARS } = await import("../src/topics/hvac/common/hvac_base_schema.js");
  assert.equal(inspectPhysicalDomain(-273, HVAC_BASE_VARS.t_db, "°C"), null);
  assert.equal(inspectPhysicalDomain(-273.16, HVAC_BASE_VARS.t_db, "°C").reason, "below-minimum");
  assert.equal(inspectPhysicalDomain(-0.001, HVAC_BASE_VARS.W, "dimless").reason, "below-minimum");
  assert.equal(inspectPhysicalDomain(0, HVAC_BASE_VARS.W, "dimless"), null);
  assert.equal(inspectPhysicalDomain(0, HVAC_BASE_VARS.P_v, "kPa"), null);
});

test("equation-level cross-variable inequalities compare mixed units canonically", () => {
  const valid = {
    L: 600,
    a: 360,
    b: 23.9747,
    _u: { L: "mm", a: "mm", b: "cm" }
  };
  assert.equal(validateRelationConstraints(valid, spanRelation, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), true);

  const invalid = {
    L: 600,
    a: 100,
    b: 239.747,
    _u: { L: "mm", a: "mm", b: "cm" }
  };
  assert.throws(
    () => validateRelationConstraints(invalid, spanRelation, SHAFT_RIGIDITY_DEFLECTION_VARS_DB),
    error => error instanceof PhysicalDomainError &&
      error.details.left === "b" &&
      error.details.operator === "<" &&
      error.details.rightVariable === "L"
  );
});

test("topic-wide bearing constraints reject impossible givens even outside the span equation path", () => {
  const valid = {
    L: 600,
    a: 360,
    b: 23.9747,
    _u: { L: "mm", a: "mm", b: "cm" }
  };
  assert.equal(validateTopicConstraints(valid, shaftRigidityDeflectionTopic, SHAFT_RIGIDITY_DEFLECTION_VARS_DB), true);

  const invalid = {
    L: 600,
    a: 100,
    b: 239.747,
    _u: { L: "mm", a: "mm", b: "cm" }
  };
  assert.throws(
    () => validateTopicConstraints(invalid, shaftRigidityDeflectionTopic, SHAFT_RIGIDITY_DEFLECTION_VARS_DB),
    error => error instanceof PhysicalDomainError && error.details.left === "b"
  );
});

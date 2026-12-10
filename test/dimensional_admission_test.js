import test from "node:test";
import assert from "node:assert/strict";

import { parseMathAST } from "../src/cas/ast.js";
import { DIMENSIONS } from "../src/core/dimensions.js";
import {
  auditExpressionDimensions,
  DimensionalContractError
} from "../src/cas/units/dimensional_analysis.js";
import { evaluatePhysicalAST } from "../src/cas/units/index.js";
import { generateProblem } from "../src/core/problem_gen.js";
import {
  admitSolverEquations,
  getSolverRelations
} from "../src/core/equation.js";

const varsDb = {
  length: { name: "Length", symbol: "L", aliases: ["L"], unit: "m", dimension: DIMENSIONS.LENGTH },
  duration: { name: "Duration", symbol: "t", unit: "s", dimension: DIMENSIONS.TIME },
  distance: { name: "Distance", unit: "m", dimension: DIMENSIONS.LENGTH },
  area: { name: "Area", unit: "m^2", dimension: DIMENSIONS.AREA },
  lengthTime: { name: "Length-time product", unit: "m*s" },
  timeOut: { name: "Elapsed time", unit: "s", dimension: DIMENSIONS.TIME },
  T1: { name: "Initial absolute temperature", unit: "°C", dimension: DIMENSIONS.TEMPERATURE },
  T2: { name: "Final absolute temperature", unit: "°C", dimension: DIMENSIONS.TEMPERATURE },
  T3: { name: "Result absolute temperature", unit: "°C", dimension: DIMENSIONS.TEMPERATURE },
  dT: { name: "Temperature interval", unit: "ΔK", dimension: DIMENSIONS.TEMPERATURE }
};

test("runtime dimensional audit rejects unlike addition and subtraction", () => {
  for (const expression of ["length + duration", "length - duration"]) {
    const audit = auditExpressionDimensions(expression, "distance", varsDb);
    assert.equal(audit.status, "mismatch", expression);
    assert.throws(
      () => evaluatePhysicalAST(parseMathAST(expression), {
        length: 2, duration: 3, _u: { length: "m", duration: "s" }
      }, "distance", varsDb),
      error => error instanceof DimensionalContractError &&
        error.code === "DIMENSIONAL_CONTRACT_VIOLATION"
    );
  }
});

test("multiplication, division, and literal powers compose dimensions", () => {
  const cases = [
    ["length * duration", "lengthTime"],
    ["length / duration", "distancePerTime"],
    ["length ^ 2", "area"]
  ];
  const extendedVars = {
    ...varsDb,
    distancePerTime: { unit: "m/s", dimension: DIMENSIONS.VELOCITY }
  };
  for (const [expression, target] of cases) {
    assert.equal(
      auditExpressionDimensions(expression, target, extendedVars).status,
      "consistent",
      expression
    );
  }
});

test("function calls enforce dimensionless or angle arguments", () => {
  const functionsDb = {
    ...varsDb,
    angle: { unit: "rad", dimension: DIMENSIONS.ANGLE },
    ratio: { unit: "ratio", dimension: DIMENSIONS.DIMENSIONLESS },
    scalar: { unit: "dimless", dimension: DIMENSIONS.DIMENSIONLESS }
  };
  assert.equal(auditExpressionDimensions("sin(angle)", "ratio", functionsDb).status, "consistent");
  assert.equal(auditExpressionDimensions("exp(scalar)", "ratio", functionsDb).status, "consistent");
  assert.equal(auditExpressionDimensions("sin(length)", "ratio", functionsDb).status, "mismatch");
  assert.equal(auditExpressionDimensions("log(duration)", "ratio", functionsDb).status, "mismatch");
});

test("canonical aliases resolve to the same registered variable dimension", () => {
  const aliasAudit = auditExpressionDimensions("L", "distance", varsDb);
  assert.equal(aliasAudit.status, "consistent");
  assert.deepEqual(aliasAudit.inferredDimension, { L: 1 });
});

test("strict requiredUnits contracts reject mismatched and unknown token units", () => {
  const state = { duration: 5, length: 5, _u: { duration: "s", length: "m" } };
  assert.throws(
    () => evaluatePhysicalAST(parseMathAST("duration"), state, "distance", varsDb,
      { duration: "s", distance: "m" }),
    DimensionalContractError
  );
  assert.throws(
    () => evaluatePhysicalAST(parseMathAST("duration"), state, "timeOut", varsDb,
      { duration: "not-a-registered-unit", timeOut: "s" }),
    DimensionalContractError
  );
  const valid = evaluatePhysicalAST(
    parseMathAST("duration"),
    state,
    "timeOut",
    varsDb,
    { duration: "s", timeOut: "s" }
  );
  assert.equal(valid.value, 5);
});

test("pure-physics evaluation rejects mismatches in mixed display-unit frames", () => {
  assert.throws(
    () => evaluatePhysicalAST(
      parseMathAST("length + duration"),
      { length: 2, duration: 3, _u: { length: "ft", duration: "s" } },
      "distance",
      varsDb
    ),
    DimensionalContractError
  );
});

test("absolute and delta temperature arithmetic retains affine semantics", () => {
  assert.equal(auditExpressionDimensions("T1 - T2", "dT", varsDb).status, "consistent");
  assert.equal(auditExpressionDimensions("T1 + dT", "T3", varsDb).status, "consistent");
  assert.equal(auditExpressionDimensions("dT + T1", "T3", varsDb).status, "consistent");
  assert.equal(auditExpressionDimensions("T1 - T2", "T3", varsDb).status, "mismatch");
  assert.equal(auditExpressionDimensions("T1 + T2", "dT", varsDb).status, "mismatch");
  assert.equal(auditExpressionDimensions("T1 + dT", "dT", varsDb).status, "mismatch");

  const difference = evaluatePhysicalAST(
    parseMathAST("T1 - T2"),
    { T1: 30, T2: 20, _u: { T1: "°C", T2: "°C" } },
    "dT",
    varsDb
  );
  assert.ok(Math.abs(difference.value - 10) < 1e-10);
  const sum = evaluatePhysicalAST(
    parseMathAST("T1 + dT"),
    { T1: 30, dT: 10, _u: { T1: "°C", dT: "ΔK" } },
    "T3",
    varsDb
  );
  assert.ok(Math.abs(sum.value - 40) < 1e-10);
});

test("strict dimensional mismatches, unknowns, and missing audits are excluded from solver projection", () => {
  const strict = {
    id: "strict-time-as-length",
    name: "Strict time as length",
    baseFormula: "distance = duration",
    nodes: ["distance", "duration"],
    requiredUnits: { distance: "m", duration: "s" },
    solverCapable: true
  };
  const unknown = {
    id: "strict-unknown-unit",
    name: "Unknown unit",
    baseFormula: "timeOut = duration",
    nodes: ["timeOut", "duration"],
    requiredUnits: { timeOut: "s", duration: "unknown-unit" },
    solverCapable: true
  };
  const missing = {
    id: "strict-missing-audit",
    name: "Missing equality",
    baseFormula: "duration",
    nodes: ["timeOut", "duration"],
    requiredUnits: { timeOut: "s", duration: "s" },
    solverCapable: true
  };
  const [admittedStrict, admittedUnknown, admittedMissing] =
    admitSolverEquations([strict, unknown, missing], varsDb);
  assert.equal(admittedStrict.solverCapable, false);
  assert.equal(admittedStrict.solverAdmission.reason, "strict-dimensional-contract-unverified");
  assert.equal(admittedUnknown.solverCapable, false);
  assert.equal(admittedMissing.solverCapable, false);
  assert.deepEqual(getSolverRelations([admittedStrict, admittedUnknown, admittedMissing]), []);
});

test("valid strict empirical relations remain solver-capable and retain equation identity", () => {
  const valid = {
    id: "strict-time-identity",
    name: "Strict time identity",
    baseFormula: "timeOut = duration",
    nodes: ["timeOut", "duration"],
    requiredUnits: { timeOut: "s", duration: "s" },
    classification: "empirical",
    solverCapable: true
  };
  const [admitted] = admitSolverEquations([valid], varsDb);
  const relations = getSolverRelations([admitted]);
  assert.equal(admitted.solverCapable, true);
  assert.equal(admitted.solverAdmission.eligible, true);
  assert.equal(admitted.dimensionalAudit.base.status, "consistent");
  assert.equal(relations.length, 1);
  assert.strictEqual(relations[0], admitted);
});

test("problem generation cannot re-admit an excluded equation through a supplied relation list", () => {
  const invalid = {
    id: "strict-generator-bypass",
    name: "Invalid strict relation",
    baseFormula: "distance = duration",
    nodes: ["distance", "duration"],
    requiredUnits: { distance: "m", duration: "s" },
    solverCapable: true
  };
  const topic = {
    id: "strict-generator-bypass-topic",
    title: "Strict generator bypass",
    varsDb,
    equations: [invalid],
    solverRelations: [invalid],
    createSystem: ({ sys }) => ({
      sys,
      distance: 3,
      duration: 5,
      _u: { distance: "m", duration: "s" }
    })
  };
  assert.throws(
    () => generateProblem(topic, () => 0, { mode: "SI" }),
    /Failed to generate valid problem/
  );
});

test("one invalid system variant excludes the strict equation from every solver frame", () => {
  const equation = {
    id: "strict-variant-mismatch",
    name: "Variant mismatch",
    baseFormula: "timeOut = duration",
    nodes: ["timeOut", "duration"],
    requiredUnits: { timeOut: "s", duration: "s" },
    variants: {
      US: {
        baseFormula: "distance = duration",
        nodes: ["distance", "duration"],
        requiredUnits: { distance: "m", duration: "s" }
      }
    },
    solverCapable: true
  };
  const [admitted] = admitSolverEquations([equation], varsDb);
  assert.equal(admitted.dimensionalAudit.base.status, "consistent");
  assert.equal(admitted.dimensionalAudit.variants.US.status, "mismatch");
  assert.equal(admitted.solverCapable, false);
  assert.deepEqual(getSolverRelations([admitted]), []);
});

test("raw strict equations fail closed when their dimensional audit is unknown", () => {
  const equation = {
    id: "strict-no-schema",
    name: "No schema",
    baseFormula: "timeOut = duration",
    nodes: ["timeOut", "duration"],
    unitContract: { strict: true },
    solverCapable: true
  };
  assert.deepEqual(getSolverRelations([equation]), []);
});

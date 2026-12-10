import { test } from "node:test";
import assert from "node:assert/strict";

import { DIMENSIONS } from "../src/core/dimensions.js";
import { parseMathAST } from "../src/cas/ast.js";
import { evaluatePhysicalAST } from "../src/cas/units/evaluator.js";
import { auditExpressionDimensions } from "../src/cas/units/dimensional_analysis.js";
import { applyDimensionalSolverAdmission, getSolverRelations } from "../src/core/equation.js";
import { solveDAG, canSolveTarget } from "../src/core/graph_solver.js";
import { loadAllTopics } from "../src/topics/index.js";

const varsDb = {
  F: { name: "Force", unit: "N", dimension: DIMENSIONS.FORCE },
  m: { name: "Mass", unit: "kg", dimension: DIMENSIONS.MASS },
  a: { name: "Acceleration", unit: "m/s^2", dimension: DIMENSIONS.ACCELERATION }
};

function newtonEquation(overrides = {}) {
  return {
    id: "eq_strict_newton_law",
    name: "Newton's second law",
    canonicalTex: "F = ma",
    baseFormula: "F = m * a",
    nodes: ["F", "m", "a"],
    requiredUnits: { F: "N", m: "kg", a: "m/s^2" },
    variants: {
      US: {
        baseFormula: "F = m * a",
        nodes: ["F", "m", "a"],
        requiredUnits: { F: "lb_f", m: "slug", a: "ft/s^2" }
      }
    },
    ...overrides
  };
}

test("angle, count, and percentage retain semantic units without false physical dimensions", () => {
  const semanticVars = {
    mass: { unit: "kg", dimension: DIMENSIONS.MASS },
    fraction: { unit: "%", dimension: DIMENSIONS.DIMENSIONLESS },
    massOut: { unit: "kg", dimension: DIMENSIONS.MASS },
    toothPitch: { unit: "mm", dimension: DIMENSIONS.LENGTH },
    toothCount: { unit: "teeth", dimension: DIMENSIONS.COUNT },
    pitchDiameter: { unit: "mm", dimension: DIMENSIONS.LENGTH },
    torque: { unit: "N*m", dimension: DIMENSIONS.TORQUE },
    torsionalStiffness: { unit: "N*m/rad", dimension: DIMENSIONS.TORSIONAL_STIFFNESS },
    twist: { unit: "rad", dimension: DIMENSIONS.ANGLE }
  };
  assert.equal(
    auditExpressionDimensions("mass * (1 - fraction)", "massOut", semanticVars).status,
    "consistent"
  );
  assert.equal(
    auditExpressionDimensions("toothPitch * toothCount", "pitchDiameter", semanticVars).status,
    "consistent"
  );
  assert.equal(
    auditExpressionDimensions("torque / torsionalStiffness", "twist", semanticVars).status,
    "consistent"
  );
});

test("dimensional inference composes powers and function arguments and resolves aliases", () => {
  const formulaVars = {
    length: { unit: "m", dimension: DIMENSIONS.LENGTH, aliases: ["radius"] },
    area: { unit: "m^2", dimension: DIMENSIONS.AREA },
    angle: { unit: "rad", dimension: DIMENSIONS.ANGLE },
    scalar: { unit: "dimless", dimension: DIMENSIONS.DIMENSIONLESS }
  };
  assert.equal(auditExpressionDimensions("length^2", "area", formulaVars).status, "consistent");
  assert.equal(auditExpressionDimensions("sqrt(area)", "length", formulaVars).status, "consistent");
  assert.equal(auditExpressionDimensions("radius^2", "area", formulaVars).status, "consistent");
  assert.equal(auditExpressionDimensions("sin(angle)", "scalar", formulaVars).status, "consistent");
  assert.equal(auditExpressionDimensions("sin(length)", "scalar", formulaVars).status, "mismatch");
  assert.equal(auditExpressionDimensions("exp(length)", "scalar", formulaVars).status, "mismatch");
});

test("absolute and interval temperature arithmetic preserves affine semantics", () => {
  const temperatureVars = {
    T1: { unit: "°C", dimension: DIMENSIONS.TEMPERATURE },
    T2: { unit: "°C", dimension: DIMENSIONS.TEMPERATURE },
    dT: { unit: "Δ°C", dimension: DIMENSIONS.TEMPERATURE },
    T_out: { unit: "°C", dimension: DIMENSIONS.TEMPERATURE },
    dT_out: { unit: "Δ°C", dimension: DIMENSIONS.TEMPERATURE }
  };
  const state = {
    T1: 20,
    T2: 10,
    dT: 5,
    _u: { T1: "°C", T2: "°C", dT: "Δ°C" }
  };
  const evaluate = (formula, target) => evaluatePhysicalAST(
    parseMathAST(formula), state, target, temperatureVars
  );

  const averagingAbsoluteTemperatures = evaluate("(T1 + T2) / 2", "T_out");
  assert.equal(averagingAbsoluteTemperatures.dimensionalAudit.status, "consistent");
  assert.ok(Math.abs(averagingAbsoluteTemperatures.value - 15) < 1e-10);

  const subtractingAbsoluteTemperatures = evaluate("T1 - T2", "dT_out");
  assert.equal(subtractingAbsoluteTemperatures.dimensionalAudit.status, "consistent");
  assert.ok(Math.abs(subtractingAbsoluteTemperatures.value - 10) < 1e-10);

  const subtractingAbsoluteTemperaturesIntoPointFrame = evaluate("T1 - T2", "T_out");
  assert.ok(Number.isNaN(subtractingAbsoluteTemperaturesIntoPointFrame.value));
  assert.equal(subtractingAbsoluteTemperaturesIntoPointFrame.dimensionalAudit.status, "mismatch");

  const subtractingIntervalFromPoint = evaluate("T1 - dT", "T_out");
  assert.equal(subtractingIntervalFromPoint.dimensionalAudit.status, "consistent");
  assert.ok(Math.abs(subtractingIntervalFromPoint.value - 15) < 1e-10);

  const subtractingIntervals = evaluate("dT - dT", "dT_out");
  assert.equal(subtractingIntervals.dimensionalAudit.status, "consistent");
  assert.equal(subtractingIntervals.value, 0);

  const addingIntervalToPoint = evaluate("T1 + dT", "T_out");
  assert.equal(addingIntervalToPoint.dimensionalAudit.status, "consistent");
  assert.ok(Math.abs(addingIntervalToPoint.value - 25) < 1e-10);

  const addingPointToInterval = evaluate("dT + T1", "T_out");
  assert.equal(addingPointToInterval.dimensionalAudit.status, "consistent");
  assert.ok(Math.abs(addingPointToInterval.value - 25) < 1e-10);

  const addingIntervals = evaluate("dT + dT", "dT_out");
  assert.equal(addingIntervals.dimensionalAudit.status, "consistent");
  assert.ok(Math.abs(addingIntervals.value - 10) < 1e-10);

  const subtractingPointFromInterval = evaluate("dT - T1", "dT_out");
  assert.ok(Number.isNaN(subtractingPointFromInterval.value));
  assert.equal(subtractingPointFromInterval.dimensionalAudit.status, "mismatch");
});

test("dimensional admission is reused for the same equation/schema and recomputed for a new schema", () => {
  const equation = {
    id: "cacheable-newton-relation",
    nodes: ["F", "m", "a"],
    baseFormula: "F = m * a",
    requiredUnits: { F: "N", m: "kg", a: "m/s^2" }
  };
  const varsDb = {
    F: { unit: "N", dimension: DIMENSIONS.FORCE },
    m: { unit: "kg", dimension: DIMENSIONS.MASS },
    a: { unit: "m/s^2", dimension: DIMENSIONS.ACCELERATION }
  };
  const admitted = applyDimensionalSolverAdmission(equation, varsDb);
  assert.equal(admitted.solverAdmission.admitted, true);
  assert.strictEqual(applyDimensionalSolverAdmission(admitted, varsDb), admitted);
  assert.strictEqual(getSolverRelations([admitted], varsDb)[0], admitted);

  const equivalentSchema = { ...varsDb };
  const recomputed = applyDimensionalSolverAdmission(admitted, equivalentSchema);
  assert.notStrictEqual(recomputed, admitted);
  assert.equal(recomputed.solverAdmission.admitted, true);
});

test("pure and strict empirical evaluators reject mismatches before exposing numeric values", () => {
  const dimensionalVars = {
    length: { unit: "m", dimension: DIMENSIONS.LENGTH },
    duration: { unit: "s", dimension: DIMENSIONS.TIME },
    distance: { unit: "m", dimension: DIMENSIONS.LENGTH }
  };
  const pureState = {
    sys: "SI",
    length: 2,
    duration: 3,
    _u: { length: "m", duration: "s", distance: "m" }
  };
  const pureMismatch = evaluatePhysicalAST(
    parseMathAST("length + duration"), pureState, "distance", dimensionalVars
  );
  assert.ok(Number.isNaN(pureMismatch.value));
  assert.equal(pureMismatch.dimensionalAudit.status, "mismatch");

  const empiricalVars = {
    t: { unit: "s", dimension: DIMENSIONS.TIME },
    L: { unit: "m", dimension: DIMENSIONS.LENGTH }
  };
  const empiricalState = { sys: "SI", t: 5, L: 5, _u: { t: "s", L: "m" } };
  const empiricalMismatch = evaluatePhysicalAST(
    parseMathAST("t"), empiricalState, "L", empiricalVars, { t: "s", L: "m" }
  );
  assert.ok(Number.isNaN(empiricalMismatch.value));
  assert.equal(empiricalMismatch.dimensionalAudit.status, "mismatch");

  const validState = {
    sys: "SI",
    F: 10,
    m: 2,
    a: 5,
    _u: { F: "N", m: "kg", a: "m/s^2" }
  };
  const validEmpirical = evaluatePhysicalAST(
    parseMathAST("m * a"),
    validState,
    "F",
    varsDb,
    { F: "N", m: "kg", a: "m/s^2" }
  );
  assert.equal(validEmpirical.dimensionalAudit.status, "consistent");
  assert.equal(validEmpirical.value, 10);
});

test("temperature differences derived from energy and heat-capacity terms use the declared interval frame", () => {
  const thermalVars = {
    Q: { unit: "J", dimension: DIMENSIONS.ENERGY },
    m: { unit: "kg", dimension: DIMENSIONS.MASS },
    cp: { unit: "J/(kg*ΔK)", dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY },
    dT: { unit: "Δ°C", dimension: DIMENSIONS.TEMPERATURE },
    T_in: { unit: "°C", dimension: DIMENSIONS.TEMPERATURE },
    T_out: { unit: "°C", dimension: DIMENSIONS.TEMPERATURE }
  };
  assert.equal(
    auditExpressionDimensions("Q / (m * cp)", "dT", thermalVars).status,
    "consistent"
  );

  const state = {
    sys: "SI",
    Q: 4180,
    m: 1,
    cp: 4180,
    T_in: 20,
    _u: { Q: "J", m: "kg", cp: "J/(kg*ΔK)", T_in: "°C" }
  };
  const heatedPoint = evaluatePhysicalAST(
    parseMathAST("T_in + Q / (m * cp)"), state, "T_out", thermalVars
  );
  assert.equal(heatedPoint.dimensionalAudit.status, "consistent");
  assert.ok(Math.abs(heatedPoint.value - 21) < 1e-10);
});

test("known mismatches are excluded for non-strict equations while unknown legacy audits remain eligible", () => {
  const mismatch = {
    id: "non-strict-known-mismatch",
    name: "Dimensionally invalid non-strict equation",
    canonicalTex: "F = m + a",
    baseFormula: "F = m + a",
    nodes: ["F", "m", "a"],
    solverCapable: true
  };
  const excluded = applyDimensionalSolverAdmission(mismatch, varsDb);
  assert.equal(excluded.dimensionalAudit.base.status, "mismatch");
  assert.equal(excluded.solverCapable, false);
  assert.equal(excluded.solverAdmission.admitted, false);
  assert.equal(excluded.solverExclusion.code, "DIMENSIONAL_MISMATCH");
  assert.deepEqual(getSolverRelations([excluded], varsDb), []);

  const unknown = {
    id: "non-strict-unknown-audit",
    name: "Legacy unknown equation",
    canonicalTex: "F = m * unknown",
    baseFormula: "F = m * unknown",
    nodes: ["F", "m", "unknown"],
    solverCapable: true
  };
  const preserved = applyDimensionalSolverAdmission(unknown, varsDb);
  assert.equal(preserved.dimensionalAudit.base.status, "unknown");
  assert.equal(preserved.solverCapable, true);
  assert.equal(preserved.solverAdmission.admitted, true);
  assert.equal(preserved.solverAdmission.reason, "non-strict-dimensional-audit-unknown");
});

test("strict dimensional admission accepts complete consistent base and system contracts", () => {
  const admitted = applyDimensionalSolverAdmission(newtonEquation(), varsDb);
  assert.equal(admitted.solverCapable, true);
  assert.equal(admitted.solverAdmission.admitted, true);
  assert.equal(admitted.solverAdmission.strict, true);
  assert.deepEqual(admitted.solverAdmission.audits.map(audit => audit.status), [
    "consistent",
    "consistent"
  ]);
});

test("strict dimensional admission rejects incomplete, mismatched, and unregistered contracts", () => {
  const incomplete = applyDimensionalSolverAdmission(newtonEquation({
    variants: {},
    requiredUnits: { F: "N", m: "kg" }
  }), varsDb);
  assert.equal(incomplete.solverCapable, false);
  assert.match(incomplete.solverAdmission.reason, /omits required token.*a/i);

  const mismatched = applyDimensionalSolverAdmission(newtonEquation({
    variants: {},
    requiredUnits: { F: "N", m: "kg", a: "s" }
  }), varsDb);
  assert.equal(mismatched.solverCapable, false);
  assert.match(mismatched.solverAdmission.reason, /dimensionally incompatible|dimensions differ/i);

  const unregistered = applyDimensionalSolverAdmission(newtonEquation({
    variants: {},
    requiredUnits: { F: "N", m: "kg", a: "unregistered_acceleration_unit" }
  }), varsDb);
  assert.equal(unregistered.solverCapable, false);
  assert.match(unregistered.solverAdmission.reason, /unregistered|unknown/i);
});

test("a failed strict system variant excludes the whole equation and cannot be re-admitted", () => {
  const invalid = newtonEquation({
    variants: {
      US: {
        baseFormula: "F = m * a",
        nodes: ["F", "m", "a"],
        requiredUnits: { F: "lb_f", m: "slug", a: "ft" }
      }
    }
  });
  const excluded = applyDimensionalSolverAdmission(invalid, varsDb);
  assert.equal(excluded.solverCapable, false);
  assert.equal(excluded.solverAdmission.admitted, false);
  assert.ok(excluded.solverExclusion);
  assert.deepEqual(getSolverRelations([excluded], varsDb), []);
  assert.deepEqual(solveDAG(["m", "a"], { sys: "SI", F: 10, m: 2, a: 5 }, [invalid], varsDb), []);
  assert.equal(
    canSolveTarget(["m", "a"], "F", [invalid], { sys: "SI", F: 10, m: 2, a: 5 }, varsDb),
    false
  );
});

test("valid strict equations remain reachable through the shared graph boundary", () => {
  const valid = newtonEquation();
  const system = { sys: "SI", F: 10, m: 2, a: 5 };
  const relations = getSolverRelations([valid], varsDb);
  assert.equal(relations.length, 1);
  assert.equal(relations[0].solverAdmission.admitted, true);
  const steps = solveDAG(["m", "a"], system, relations, varsDb);
  assert.equal(steps.length, 1);
  assert.equal(steps[0].targetVar, "F");
  assert.equal(canSolveTarget(["m", "a"], "F", [valid], system, varsDb), true);
});

test("loaded topics enforce every mismatch/strict-unknown audit at the solver boundary", async () => {
  const topics = await loadAllTopics();
  const exclusions = topics.flatMap(topic =>
    (topic.solverExclusions || []).map(equation => ({ topic, equation }))
  );
  assert.ok(exclusions.length > 0, "the audited inventory should expose known exclusions");

  for (const topic of topics) {
    const relationIds = new Set((topic.solverRelations || []).map(relation => relation.id));
    for (const equation of (topic.equations || []).flat(Infinity)) {
      if (!Array.isArray(equation?.nodes)) continue;
      const admission = equation.solverAdmission;
      assert.ok(admission, `${topic.id}/${equation.id} must carry one admission decision`);
      const audits = admission.audits || [];
      const hasForbiddenAudit = audits.some(audit =>
        audit.status === "mismatch" || (admission.strict && audit.status !== "consistent")
      );
      if (hasForbiddenAudit) {
        assert.equal(admission.admitted, false, `${topic.id}/${equation.id}`);
        assert.equal(equation.solverCapable, false, `${topic.id}/${equation.id}`);
        assert.ok(equation.solverExclusion?.message, `${topic.id}/${equation.id} needs an inspectable exclusion`);
        assert.ok(!relationIds.has(equation.id), `${topic.id}/${equation.id} must not enter solverRelations`);
      } else if (equation.solverCapable === false) {
        assert.equal(admission.admitted, false, `${topic.id}/${equation.id}`);
        assert.equal(admission.reason, "equation-explicitly-non-solver-capable", `${topic.id}/${equation.id}`);
        assert.equal(equation.solverExclusion, undefined, `${topic.id}/${equation.id} is not a dimensional exclusion`);
      } else if (admission.strict) {
        assert.ok(audits.every(audit => audit.status === "consistent"), `${topic.id}/${equation.id}`);
        assert.equal(admission.admitted, true, `${topic.id}/${equation.id}`);
      } else if (audits.some(audit => audit.status === "unknown")) {
        assert.equal(admission.admitted, true, `${topic.id}/${equation.id}`);
        assert.equal(admission.reason, "non-strict-dimensional-audit-unknown", `${topic.id}/${equation.id}`);
      }
    }
  }

  for (const { topic, equation } of exclusions) {
    assert.equal(equation.solverCapable, false, `${topic.id}/${equation.id}`);
    assert.equal(equation.solverAdmission?.admitted, false, `${topic.id}/${equation.id}`);
    assert.ok(equation.solverAdmission?.reason, `${topic.id}/${equation.id} needs an inspectable reason`);
    assert.ok(!topic.solverRelations.some(relation => relation.id === equation.id));
  }
});

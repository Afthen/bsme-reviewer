import { test } from "node:test";
import assert from "node:assert/strict";

import { DIMENSIONS } from "../src/core/dimensions.js";
import { parseMathAST } from "../src/cas/ast.js";
import { evaluatePhysicalAST } from "../src/cas/units/evaluator.js";
import { auditExpressionDimensions } from "../src/cas/units/dimensional_analysis.js";
import { applyDimensionalSolverAdmission, getSolverRelations } from "../src/core/equation.js";
import { solveDAG, canSolveTarget } from "../src/core/graph_solver.js";
import { loadAllTopics } from "../src/topics/index.js";
import { createGroundTruthSystem } from "../src/topics/machine_design/spur_gears/system.js";
import { createGroundTruthHelicalSystem } from "../src/topics/machine_design/helical_gears/system.js";
import { createAirPropertiesSystem } from "../src/topics/hvac/air_properties/system.js";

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

test("unary negation preserves dimensions instead of subtracting from a dimensionless zero", () => {
  const stressVars = {
    sigma: { unit: "MPa", dimension: DIMENSIONS.PRESSURE },
    tau: { unit: "MPa", dimension: DIMENSIONS.PRESSURE },
    ratio: { unit: "dimless", dimension: DIMENSIONS.DIMENSIONLESS }
  };
  assert.equal(auditExpressionDimensions("-sigma", "sigma", stressVars).status, "consistent");
  assert.equal(auditExpressionDimensions("-sigma / tau", "ratio", stressVars).status, "consistent");
  assert.equal(auditExpressionDimensions("-(sigma - tau)", "sigma", stressVars).status, "consistent");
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
  assert.strictEqual(applyDimensionalSolverAdmission(equation, varsDb), admitted);
  assert.strictEqual(getSolverRelations([equation], varsDb)[0], equation);

  const equivalentSchema = { ...varsDb };
  const recomputed = applyDimensionalSolverAdmission(equation, equivalentSchema);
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
  assert.strictEqual(relations[0], valid);
  assert.equal(applyDimensionalSolverAdmission(valid, varsDb).solverAdmission.admitted, true);
  const steps = solveDAG(["m", "a"], system, relations, varsDb);
  assert.equal(steps.length, 1);
  assert.equal(steps[0].targetVar, "F");
  assert.equal(canSolveTarget(["m", "a"], "F", [valid], system, varsDb), true);
});

test("loaded topics enforce every mismatch/strict-unknown audit at the solver boundary", async () => {
  const topics = await loadAllTopics();
  const exclusions = topics.flatMap(topic =>
    (topic.solverExclusions || []).map(exclusion => ({ topic, exclusion }))
  );
  assert.ok(exclusions.length > 0, "the audited inventory should expose known exclusions");

  for (const topic of topics) {
    const relationIds = new Set((topic.solverRelations || []).map(relation => relation.id));
    for (const equation of (topic.equations || []).flat(Infinity)) {
      if (!Array.isArray(equation?.nodes)) continue;
      const admissionRecord = topic.equationAdmissions?.[equation.id];
      const admission = admissionRecord?.solverAdmission;
      assert.ok(admission, topic.id + "/" + equation.id + " must carry one sidecar admission decision");
      const audits = admission.audits || [];
      const hasForbiddenAudit = audits.some(audit =>
        audit.status === "mismatch" || (admission.strict && audit.status !== "consistent")
      );
      if (hasForbiddenAudit) {
        assert.equal(admission.admitted, false, topic.id + "/" + equation.id);
        assert.equal(admissionRecord.solverCapable, false, topic.id + "/" + equation.id);
        assert.ok(admissionRecord.solverExclusion?.message, topic.id + "/" + equation.id + " needs an inspectable exclusion");
        assert.ok(!relationIds.has(equation.id), topic.id + "/" + equation.id + " must not enter solverRelations");
      } else if (equation.solverCapable === false) {
        assert.equal(admission.admitted, false, topic.id + "/" + equation.id);
        assert.equal(admission.reason, "equation-explicitly-non-solver-capable", topic.id + "/" + equation.id);
        assert.equal(admissionRecord.solverExclusion, undefined, topic.id + "/" + equation.id + " is not a dimensional exclusion");
      } else if (admission.strict) {
        assert.ok(audits.every(audit => audit.status === "consistent"), topic.id + "/" + equation.id);
        assert.equal(admission.admitted, true, topic.id + "/" + equation.id);
      } else if (audits.some(audit => audit.status === "unknown")) {
        assert.equal(admission.admitted, true, topic.id + "/" + equation.id);
        assert.equal(admission.reason, "non-strict-dimensional-audit-unknown", topic.id + "/" + equation.id);
      }
    }
  }

  for (const { topic, exclusion } of exclusions) {
    const admissionRecord = topic.equationAdmissions?.[exclusion.equationId];
    assert.equal(admissionRecord?.solverCapable, false, topic.id + "/" + exclusion.equationId);
    assert.equal(admissionRecord?.solverAdmission?.admitted, false, topic.id + "/" + exclusion.equationId);
    assert.ok(admissionRecord?.solverAdmission?.reason, topic.id + "/" + exclusion.equationId + " needs an inspectable reason");
    assert.ok(!topic.solverRelations.some(relation => relation.id === exclusion.equationId));
  }
});

test("Carrier dew-point logarithm requires a dimensionless typed pressure ratio", () => {
  const carrierVars = {
    P_v: { name: "Water vapor pressure", unit: "kPa", dimension: DIMENSIONS.PRESSURE },
    P_ref: { name: "Reference pressure", unit: "kPa", dimension: DIMENSIONS.PRESSURE },
    T_const: { name: "Empirical temperature coefficient", unit: "ΔK", dimension: DIMENSIONS.TEMPERATURE },
    t_dp: { name: "Dew-point temperature", unit: "K", dimension: DIMENSIONS.TEMPERATURE },
    scalar: { name: "Dimensionless result", unit: "dimless", dimension: DIMENSIONS.DIMENSIONLESS }
  };

  assert.equal(
    auditExpressionDimensions("ln(P_v / P_ref)", "scalar", carrierVars).status,
    "consistent",
    "the logarithm of a ratio of explicitly typed pressures must be admissible"
  );
  assert.equal(
    auditExpressionDimensions("ln(P_v)", "scalar", carrierVars).status,
    "mismatch",
    "a dimensional pressure must not be passed directly to ln"
  );

  const state = {
    sys: "SI",
    P_v: 1.558,
    P_ref: 100,
    T_const: 5333.33,
    _u: { P_v: "kPa", P_ref: "kPa", T_const: "ΔK", t_dp: "K" }
  };
  const requiredUnits = {
    P_v: "kPa",
    P_ref: "kPa",
    T_const: "ΔK",
    t_dp: "K"
  };
  const result = evaluatePhysicalAST(
    parseMathAST("T_const / (14.43509 - ln(P_v / P_ref))"),
    state,
    "t_dp",
    carrierVars,
    requiredUnits
  );

  assert.equal(result.dimensionalAudit.status, "consistent");
  assert.ok(Number.isFinite(result.value));
  assert.ok(Math.abs(result.value - 286.7876) < 0.01,
    "the typed Carrier dew-point relation must preserve its independent Kelvin result");
});

test("psychrometric empirical relations remain admitted and evaluate with typed coefficients", async () => {
  const topics = await loadAllTopics();
  const topic = topics.find(item => item.id === "hvac_air_properties");
  assert.ok(topic, "Air Properties topic must load");
  const relationIds = [
    "eq_psat_db",
    "eq_pwb_wb",
    "eq_pv_dp",
    "eq_carrier_pv",
    "eq_air_enthalpy",
    "eq_specific_volume"
  ];

  for (const sys of ["SI", "US"]) {
    const state = createAirPropertiesSystem({ sys });
    for (const relationId of relationIds) {
      const relation = topic.equations.find(item => item.id === relationId);
      assert.ok(relation, "Missing psychrometric production relation " + relationId);
      const admission = topic.equationAdmissions?.[relationId];
      assert.equal(admission?.solverAdmission?.admitted, true,
        relationId + " must remain solver-admissible: " + admission?.solverAdmission?.reason);
      assert.strictEqual(topic.solverRelations.find(item => item.id === relationId), relation,
        relationId + " must retain canonical equation identity");

      const target = relation.nodes[0];
      const rhs = relation.baseFormula.slice(relation.baseFormula.indexOf("=") + 1);
      const result = evaluatePhysicalAST(
        parseMathAST(rhs), state, target, topic.varsDb, relation.requiredUnits
      );
      assert.equal(result.dimensionalAudit?.status, "consistent",
        relationId + "/" + sys + ": " + JSON.stringify(result.dimensionalAudit));
      assert.ok(Number.isFinite(result.value));
      assert.ok(Math.abs(result.value - state[target]) < 1e-7 * Math.max(1, Math.abs(state[target])),
        relationId + "/" + sys + " must reproduce independent ground truth");
    }

    const dewPointRelation = topic.equations.find(item => item.id === "eq_pv_dp");
    const dewPointSteps = solveDAG(
      ["P_v", "P_ref", "T_const"],
      state,
      [dewPointRelation],
      topic.varsDb
    );
    const dewPointStep = dewPointSteps.find(step => step.targetVar === "t_dp");
    assert.ok(dewPointStep, "the typed Liley relation must remain invertible for dew point");
    assert.ok(dewPointStep.rhsExpr && !dewPointStep.rhsExpr.includes("t_dp"),
      "the inverse Liley step must isolate dew point from the logarithmic relation");
    const inverseResult = evaluatePhysicalAST(
      parseMathAST(dewPointStep.rhsExpr), state, "t_dp", topic.varsDb, dewPointRelation.requiredUnits
    );
    assert.equal(inverseResult.dimensionalAudit?.status, "consistent");
    assert.ok(Math.abs(inverseResult.value - state.t_dp) < 1e-6 * Math.max(1, Math.abs(state.t_dp)),
      "the inverse Liley expression must match the ground-truth dew point");
  }
});

test("typed Buckingham coefficients preserve production equations and SI/US physical-state parity", async () => {
  const topics = await loadAllTopics();
  const newtonsPerPoundForce = 4.4482216152605;
  const poundsForcePerNewton = 1 / newtonsPerPoundForce;
  const inchesPerMillimetre = 1 / 25.4;
  const feetPerMetre = 3.28083989501312;
  const deformationSI = 400;
  const deformationUS = deformationSI * poundsForcePerNewton / inchesPerMillimetre;

  for (const [siSystem, usSystem] of [
    [createGroundTruthSystem({ sys: "SI" }), createGroundTruthSystem({ sys: "US" })],
    [createGroundTruthHelicalSystem({ sys: "SI" }), createGroundTruthHelicalSystem({ sys: "US" })]
  ]) {
    assert.equal(siSystem.C_d, deformationSI);
    assert.ok(Math.abs(usSystem.C_d - deformationUS) < 1e-9);
    assert.equal(siSystem.k_buck, 21);
    assert.equal(usSystem.k_buck, 0.05);
  }

  const siState = {
    sys: "SI", W_t: 1000, V_m: 10, b: 10, C_d: deformationSI,
    k_buck: 21, psi: 20,
    _u: { W_t: "N", V_m: "m/s", b: "mm", C_d: "N/mm", k_buck: "N^0.5*s/m", psi: "°", F_D: "N" }
  };
  const usState = {
    sys: "US",
    W_t: 1000 / newtonsPerPoundForce,
    V_m: 10 * 60 * feetPerMetre,
    b: 10 / 25.4,
    C_d: deformationUS,
    k_buck: 0.05,
    psi: 20,
    _u: { W_t: "lb", V_m: "ft/min", b: "in", C_d: "lb_f/in", k_buck: "lb_f^0.5*min/ft", psi: "°", F_D: "lb" }
  };

  for (const [topicId, equationId, helical] of [
    ["spur_gears", "eq_spur_buckingham", false],
    ["helical_gears", "eq_helical_buckingham", true]
  ]) {
    const topic = topics.find(item => item.id === topicId);
    assert.ok(topic, `Missing loaded topic [${topicId}]`);
    const equation = topic.equations.find(item => item.id === equationId);
    assert.ok(equation, `Missing production equation [${equationId}]`);
    assert.equal(topic.equationAdmissions?.[equationId]?.solverAdmission?.admitted, true,
      `${equationId} must remain solver-admissible with typed empirical coefficients`);
    assert.strictEqual(topic.solverRelations.find(item => item.id === equationId), equation,
      `${equationId} solver projection must preserve canonical equation identity`);
    assert.ok(equation.nodes.includes("k_buck"),
      `${equationId} must expose its coefficient as an explicit typed input`);

    const evaluateVariant = (system, state) => {
      const variant = equation.variants[system];
      assert.ok(variant?.requiredUnits?.k_buck,
        `${equationId}/${system} must declare the coefficient unit`);
      const rhs = variant.baseFormula.slice(variant.baseFormula.indexOf("=") + 1);
      const result = evaluatePhysicalAST(
        parseMathAST(rhs), state, "F_D", topic.varsDb, variant.requiredUnits
      );
      assert.equal(result.dimensionalAudit?.status, "consistent",
        `${equationId}/${system}: ${JSON.stringify(result.dimensionalAudit)}`);
      assert.ok(Number.isFinite(result.value));
      return result.value;
    };

    const siActual = evaluateVariant("SI", siState);
    const usActual = evaluateVariant("US", usState);

    // A strict relation's requiredUnits are a complete unit frame even when
    // the caller has no explicit S._u map and the target schema has no default unit.
    const siVariant = equation.variants.SI;
    const siRhs = siVariant.baseFormula.slice(siVariant.baseFormula.indexOf("=") + 1);
    const siStateWithoutUnitFrame = { ...siState };
    delete siStateWithoutUnitFrame._u;
    const noFrameResult = evaluatePhysicalAST(
      parseMathAST(siRhs), siStateWithoutUnitFrame, "F_D", topic.varsDb, siVariant.requiredUnits
    );
    assert.equal(noFrameResult.dimensionalAudit?.status, "consistent");
    assert.ok(Math.abs(noFrameResult.value - siActual) < 1e-8 * Math.max(1, Math.abs(siActual)));
    // Independently evaluated reference outputs for the stated physical input
    // state and the cited Buckingham relation; the published coefficients are rounded.
    const reference = helical
      ? { si: 4224.935997714381, us: 4215.860344114631 }
      : { si: 4740.506086327686, us: 4729.584130173886 };
    assert.ok(Math.abs(siActual - reference.si) < 0.01,
      `${equationId}: SI reference mismatch: ${siActual} N`);
    const usNormalised = usActual * newtonsPerPoundForce;
    assert.ok(Math.abs(usNormalised - reference.us) < 0.01,
      `${equationId}: US reference mismatch: ${usNormalised} N`);
    assert.ok(Math.abs(usNormalised - siActual) / siActual < 0.003,
      `${equationId}: SI/US physical-state mismatch: SI=${siActual} N, US=${usNormalised} N`);
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import { defineRelation, systemUnitVariants } from "../src/core/relation_builder.js";
import { buildSolutionDerivationLayers } from "../src/core/solution_derivation.js";
import { buildAlignedDerivationWithAnalysis } from "../src/core/derivation.js";
import { projectLearnerKnowledge } from "../src/core/learner_knowledge.js";
import { idealBraytonTopic } from "../src/topics/powerplant_design/gas_turbine_power_plants/brayton_ideal/index.js";

const dimensionless = {
  a: { name: "A", symbol: "a", unit: "dimless", dimension: "Dimensionless" },
  b: { name: "B", symbol: "b", unit: "dimless", dimension: "Dimensionless" },
  x: { name: "X", symbol: "x", unit: "dimless", dimension: "Dimensionless" },
  y: { name: "Y", symbol: "y", unit: "dimless", dimension: "Dimensionless" },
  z: { name: "Z", symbol: "z", unit: "dimless", dimension: "Dimensionless" }
};

test("derivation graph edges compose a governing principle into an application", () => {
  const heatIn = defineRelation({
    id: "eq_test_heat_in", name: "Heat Input",
    formula: "q_in = c_p * (T_3 - T_2)",
    canonicalTex: "q_{in}=c_p(T_3-T_2)"
  });
  const heatOut = defineRelation({
    id: "eq_test_heat_out", name: "Heat Rejected",
    formula: "q_out = c_p * (T_4 - T_1)",
    canonicalTex: "q_{out}=c_p(T_4-T_1)"
  });
  const balance = defineRelation({
    id: "eq_test_cycle_balance", name: "Cycle Heat Balance",
    formula: "q_net = q_in - q_out",
    canonicalTex: "q_{net}=q_{in}-q_{out}",
    derivation: {
      title: "Cycle heat balance",
      nodes: [
        { id: "input", equationId: heatIn.id },
        { id: "rejection", equationId: heatOut.id },
        { id: "balance", equationId: "eq_test_cycle_balance" }
      ],
      edges: [
        { from: "input", to: "balance", operation: "substitute heat input" },
        { from: "rejection", to: "balance", operation: "subtract heat rejection" }
      ]
    }
  });
  const step = { ...balance, targetVar: "q_net", eqId: balance.id, expectedVal: 10 };
  const layers = buildSolutionDerivationLayers({
    step, equations: [heatIn, heatOut, balance], system: { sys: "SI" }, varsDb: {}
  });

  assert.ok(layers);
  assert.equal(layers.principleTex, "q_{net}=q_{in}-q_{out}");
  assert.match(layers.applicationFormula, /c_p/);
  assert.match(layers.applicationFormula, /T_3/);
  assert.match(layers.applicationFormula, /T_4/);
  assert.doesNotMatch(layers.applicationFormula, /q_in|q_out/);
  assert.equal(layers.instanceStep.baseFormula, layers.applicationFormula);
  assert.equal(layers.instanceStep.targetVar, "q_net");
});

test("composition resolves multi-step dependencies in topological order", () => {
  const source = defineRelation({
    id: "eq_test_source", name: "Source",
    formula: "x = a + 1", canonicalTex: "x=a+1"
  });
  const middle = defineRelation({
    id: "eq_test_middle", name: "Middle",
    formula: "b = x * 2", canonicalTex: "b=2x"
  });
  const target = defineRelation({
    id: "eq_test_target", name: "Target",
    formula: "z = b + y", canonicalTex: "z=b+y",
    derivation: {
      nodes: [
        { id: "source", equationId: source.id },
        { id: "middle", equationId: middle.id },
        { id: "target", equationId: "eq_test_target" }
      ],
      edges: [
        { from: "source", to: "middle", operation: "substitution" },
        { from: "middle", to: "target", operation: "substitution" }
      ]
    }
  });
  const layers = buildSolutionDerivationLayers({
    step: { ...target, targetVar: "z", eqId: target.id },
    equations: [source, middle, target], system: { sys: "SI" }, varsDb: dimensionless
  });
  assert.ok(layers);
  assert.match(layers.applicationFormula, /a/);
  assert.match(layers.applicationFormula, /y/);
  assert.doesNotMatch(layers.applicationFormula, /\bb\b|\bx\b/);
});

test("composition respects the active SI/US formula variant", () => {
  const source = defineRelation({
    id: "eq_test_variant_source", name: "Variant source",
    formula: "q_in = c_p * (T_3 - T_2)",
    canonicalTex: "q_{in}=c_p(T_3-T_2)",
    ...systemUnitVariants(
      "q_in = c_p * (T_3 - T_2)",
      { c_p: "kJ/(kg*ΔK)", T_3: "K", T_2: "K", q_in: "kJ/kg" },
      { c_p: "Btu/(lb_m*Δ°R)", T_3: "°R", T_2: "°R", q_in: "Btu/lb_m" },
      "q_in = 2 * c_p * (T_3 - T_2)",
      "q_{in}=2c_p(T_3-T_2)"
    )
  });
  const target = defineRelation({
    id: "eq_test_variant_target", name: "Variant target",
    formula: "q_total = q_in + q_other",
    canonicalTex: "q_{total}=q_{in}+q_{other}",
    derivation: {
      nodes: [
        { id: "source", equationId: source.id },
        { id: "target", equationId: "eq_test_variant_target" }
      ],
      edges: [{ from: "source", to: "target", operation: "substitution" }]
    }
  });
  const layers = buildSolutionDerivationLayers({
    step: { ...target, targetVar: "q_total", eqId: target.id },
    equations: [source, target], system: { sys: "US" }, varsDb: {}
  });
  assert.ok(layers);
  assert.match(layers.applicationFormula, /2/);
  assert.match(layers.applicationFormula, /q_other/);
});

test("unsupported algebraic graph edges fail closed", () => {
  const source = defineRelation({
    id: "eq_test_unmatched_source", name: "Source",
    formula: "x = a + 1", canonicalTex: "x=a+1"
  });
  const target = defineRelation({
    id: "eq_test_unmatched_target", name: "Target",
    formula: "z = b + 2", canonicalTex: "z=b+2",
    derivation: {
      nodes: [
        { id: "source", equationId: source.id },
        { id: "target", equationId: "eq_test_unmatched_target" }
      ],
      edges: [{ from: "source", to: "target", operation: "algebraic transformation" }]
    }
  });
  assert.equal(buildSolutionDerivationLayers({
    step: { ...target, targetVar: "z", eqId: target.id },
    equations: [source, target], system: { sys: "SI" }, varsDb: {}
  }), null);
});

test("numeric instance substitutes only projected learner knowledge", () => {
  const sourceX = defineRelation({
    id: "eq_test_x", name: "X source",
    formula: "a = x + 1", canonicalTex: "a=x+1"
  });
  const sourceY = defineRelation({
    id: "eq_test_y", name: "Y source",
    formula: "b = y + 2", canonicalTex: "b=y+2"
  });
  const target = defineRelation({
    id: "eq_test_z", name: "Z target",
    formula: "z = a * b", canonicalTex: "z=ab",
    derivation: {
      nodes: [
        { id: "x", equationId: sourceX.id },
        { id: "y", equationId: sourceY.id },
        { id: "z", equationId: "eq_test_z" }
      ],
      edges: [
        { from: "x", to: "z", operation: "substitute a" },
        { from: "y", to: "z", operation: "substitute b" }
      ]
    }
  });
  const layers = buildSolutionDerivationLayers({
    step: { ...target, targetVar: "z", eqId: target.id, expectedVal: 42 },
    equations: [sourceX, sourceY, target], system: { sys: "SI" }, varsDb: dimensionless
  });
  assert.ok(layers);

  const learnerSystem = projectLearnerKnowledge({
    system: {
      x: 3, y: 9876, a: 4, b: 9878, z: 39512,
      _u: { x: "dimless", y: "dimless", a: "dimless", b: "dimless", z: "dimless" }
    },
    varsDb: dimensionless,
    knownVariables: ["x"]
  });
  const instance = buildAlignedDerivationWithAnalysis(
    layers.instanceStep, learnerSystem, [], dimensionless, [], new Set(), ["x"], {}
  );
  assert.match(instance.tex, /3/);
  assert.match(instance.tex, /y/);
  assert.doesNotMatch(instance.tex, /9876|9878|39512/);
  assert.doesNotMatch(instance.tex, /42/);
  assert.equal(instance.tex.includes("\\boxed"), false);

  const answeredSystem = projectLearnerKnowledge({
    system: {
      x: 3, y: 9876, a: 4, b: 9878, z: 42,
      _u: { x: "dimless", y: "dimless", a: "dimless", b: "dimless", z: "dimless" }
    },
    varsDb: dimensionless,
    knownVariables: ["x", "z"]
  });
  const answeredInstance = buildAlignedDerivationWithAnalysis(
    layers.instanceStep, answeredSystem, [], dimensionless, [], new Set(), ["x", "z"], {}
  );
  assert.match(answeredInstance.tex, /42/);
  assert.equal(answeredInstance.tex.includes("\\boxed"), true);
});

test("steps without direct authored substitutions use the legacy derivation path", () => {
  assert.equal(buildSolutionDerivationLayers({
    step: { targetVar: "z", baseFormula: "z = x + y", canonicalTex: "z=x+y" },
    equations: [], varsDb: {}, system: { sys: "SI" }
  }), null);
});


test("the canonical Brayton net-work derivation expands turbine and compressor work", () => {
  const system = idealBraytonTopic.createSystem({ sys: "SI" });
  const target = idealBraytonTopic.equations.find(equation => equation.id === "eq_brayton_ideal_wnet");
  assert.ok(target, "canonical net-work equation must exist");

  const layers = buildSolutionDerivationLayers({
    step: { ...target, targetVar: "w_net", eqId: target.id, expectedVal: system.w_net },
    equations: idealBraytonTopic.equations,
    relations: idealBraytonTopic.equations,
    system,
    varsDb: idealBraytonTopic.varsDb
  });

  assert.ok(layers, "authored Brayton derivation graph should compose");
  assert.equal(layers.principleTex, target.canonicalTex);
  assert.match(layers.applicationFormula, /c_p/);
  assert.match(layers.applicationFormula, /T_3/);
  assert.match(layers.applicationFormula, /T_4/);
  assert.match(layers.applicationFormula, /T_2/);
  assert.match(layers.applicationFormula, /T_1/);
  assert.doesNotMatch(layers.applicationFormula, /w_t|w_c/);
});

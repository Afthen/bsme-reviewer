/**
 * Variable-load equations: numerical integration, plant metrics, and recursive diversity.
 */
import { defineRelation, compileRelations } from "../../../../core/relation_builder.js";
import {
  commonQuadratureIntervalMultiple,
  DEFAULT_QUADRATURE_METHOD,
  quadratureCoefficients,
  QUADRATURE_RULES
} from "../../../../core/numerical_quadrature.js";
import { createPlantEconomicsRelations } from "../../common/plant_economics_relations.js";
import { DEFAULT_DEMAND_HIERARCHY } from "./demand_hierarchy/model.js";
import { createDemandHierarchyRelations } from "./demand_hierarchy/relations.js";

function formulaCoefficient(coefficient, key) {
  if (coefficient === 1) return key;
  if (coefficient === 0.5) return key + " / 2";
  return coefficient + " * " + key;
}

function texCoefficient(coefficient, index) {
  const sample = "P_{" + index + "}";
  if (coefficient === 1) return sample;
  if (coefficient === 0.5) return "\\frac{1}{2}" + sample;
  return coefficient + sample;
}

function quadratureFactor(numerator, denominator) {
  if (numerator === 1 && denominator === 1) return "dt";
  if (numerator === 1) return "dt / " + denominator;
  if (denominator === 1) return numerator + " * dt";
  return numerator + " * dt / " + denominator;
}

function quadratureFactorTex(numerator, denominator) {
  if (numerator === 1 && denominator === 1) return "\\Delta t";
  if (numerator === 1) return "\\frac{\\Delta t}{" + denominator + "}";
  if (denominator === 1) return numerator + "\\Delta t";
  return "\\frac{" + numerator + "\\Delta t}{" + denominator + "}";
}

export function createQuadratureRelation(count, method) {
  const rule = QUADRATURE_RULES[method];
  if (!rule) throw new RangeError("Unknown load-profile quadrature method [" + method + "].");
  const grid = quadratureCoefficients(method, count);
  const weightedFormula = grid.coefficients
    .map((coefficient, index) => coefficient === 0
      ? null
      : formulaCoefficient(coefficient, "P_" + index))
    .filter(Boolean)
    .join(" + ");
  const weightedTex = grid.coefficients
    .map((coefficient, index) => coefficient === 0
      ? null
      : texCoefficient(coefficient, index))
    .filter(Boolean)
    .join(" + ");
  const id = "eq_load_quadrature_" + method;

  return defineRelation({
    id,
    name: "Load-Curve Energy by " + rule.name,
    masteryId: id,
    canonicalTex: "E_{actual}=" + quadratureFactorTex(
      grid.scaleNumerator,
      grid.scaleDenominator
    ) + "\\left(" + weightedTex + "\\right)",
    formula: "E_total = " + quadratureFactor(
      grid.scaleNumerator,
      grid.scaleDenominator
    ) + " * (" + weightedFormula + ")",
    derivation: {
      title: "Approximate the area under the load-time curve with " + rule.name,
      nodes: [
        { id: "continuous", equationId: "eq_load_energy_integral" },
        { id: "quadrature", equationId: id }
      ],
      edges: [{
        from: "continuous",
        to: "quadrature",
        operation: "replace the continuous integral with the method's composite sample weights"
      }]
    }
  });
}

export function createVariableLoadsRelations(
  count = commonQuadratureIntervalMultiple(),
  hierarchy = DEFAULT_DEMAND_HIERARCHY,
  method = DEFAULT_QUADRATURE_METHOD
) {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("A sampled load curve requires a positive safe-integer interval count.");
  }

  const methods = method === "all" ? Object.keys(QUADRATURE_RULES) : [method];
  const quadrature = methods.map(selected => createQuadratureRelation(count, selected));
  const selectedMethod = method === "all" ? "trapezoidal" : method;

  const energyIntegral = defineRelation({
    id: "eq_load_energy_integral",
    masteryId: "eq_pe_avg",
    name: "Energy as the Area under the Load Curve",
    canonicalTex: "E_{actual}=\\int_{t_0}^{t_1}P(t)\\,dt=P_{avg}T",
    formula: "E_total = Avg_Load * Hours_Period"
  });

  const periodDuration = defineRelation({
    id: "eq_load_period_duration",
    name: "Duration of the Load-Profile Period",
    canonicalTex: "T=n\\Delta t",
    formula: "Hours_Period = N_intervals * dt"
  });

  const peakSample = defineRelation({
    id: "eq_load_peak_sample",
    name: "Peak Load at the Profile Maximum",
    canonicalTex: "P_{max}=P_0",
    formula: "Max_Load = P_0"
  });

  const economics = createPlantEconomicsRelations({
    quadratureRelationId: "eq_load_quadrature_" + selectedMethod
  });

  return compileRelations([
    energyIntegral,
    ...quadrature,
    periodDuration,
    peakSample,
    ...economics,
    ...createDemandHierarchyRelations(hierarchy)
  ]);
}

export const VARIABLE_LOADS_RELATIONS = createVariableLoadsRelations(
  12,
  DEFAULT_DEMAND_HIERARCHY,
  "all"
);

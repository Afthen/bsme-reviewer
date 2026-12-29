/**
 * Variable-load equations: numerical integration, plant metrics, and recursive diversity.
 */
import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
import { commonQuadratureIntervalMultiple, DEFAULT_QUADRATURE_METHOD, QUADRATURE_METHODS, quadratureCoefficients, QUADRATURE_RULES } from "@core/physics/numerical_quadrature.js";
import { createPlantEconomicsRelations } from "@topics/powerplant_design/common/plant_economics_relations.js";
import { DEFAULT_DEMAND_HIERARCHY } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import { createDemandHierarchyRelations } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/relations.js";
function formulaCoefficient(coefficient, key) {
    return coefficient === 1 ? key : coefficient + " * " + key;
}
function texCoefficient(coefficient, index) {
    const sample = "P_{" + index + "}";
    if (coefficient === 1)
        return sample;
    if (coefficient === 0.5)
        return "\\frac{1}{2}" + sample;
    return coefficient + sample;
}
function quadratureFactor(numerator, denominator) {
    if (numerator === 1 && denominator === 1)
        return "dt";
    if (numerator === 1)
        return "dt / " + denominator;
    if (denominator === 1)
        return numerator + " * dt";
    return numerator + " * dt / " + denominator;
}
function quadratureFactorTex(numerator, denominator) {
    if (numerator === 1 && denominator === 1)
        return "\\Delta t";
    if (numerator === 1)
        return "\\frac{\\Delta t}{" + denominator + "}";
    if (denominator === 1)
        return numerator + "\\Delta t";
    return "\\frac{" + numerator + "\\Delta t}{" + denominator + "}";
}
export function createQuadratureRelation(count, method) {
    const rule = QUADRATURE_RULES[method];
    if (!rule)
        throw new RangeError("Unknown load-profile quadrature method [" + method + "].");
    const grid = quadratureCoefficients(method, count);
    const weightedFormula = grid.coefficients
        .map((coefficient, index) => coefficient === 0
        ? null
        : formulaCoefficient(coefficient, "P_" + index))
        .filter((value) => value !== null)
        .join(" + ");
    const weightedTex = grid.coefficients
        .map((coefficient, index) => coefficient === 0
        ? null
        : texCoefficient(coefficient, index))
        .filter((value) => value !== null)
        .join(" + ");
    const id = "eq_load_quadrature_" + method;
    const compiled = defineRelation({
        id,
        name: "Load-Curve Energy by " + rule.name,
        masteryId: id,
        canonicalTex: "E_{actual}=" + quadratureFactorTex(grid.scaleNumerator, grid.scaleDenominator) + "\\left(" + weightedTex + "\\right)",
        formula: "E_total = " + quadratureFactor(grid.scaleNumerator, grid.scaleDenominator) + " * (" + weightedFormula + ")",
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
    if (Array.isArray(compiled)) {
        const [first] = compiled;
        if (!first)
            throw new Error("Quadrature relation did not compile.");
        return first;
    }
    return compiled;
}
export function createVariableLoadsRelations(count = commonQuadratureIntervalMultiple(), hierarchy = DEFAULT_DEMAND_HIERARCHY, method = DEFAULT_QUADRATURE_METHOD) {
    if (!Number.isSafeInteger(count) || count < 1) {
        throw new RangeError("A sampled load curve requires a positive safe-integer interval count.");
    }
    const methods = method === "all" ? QUADRATURE_METHODS : [method];
    const quadrature = methods.map(selected => createQuadratureRelation(count, selected));
    const selectedMethod = method === "all" ? DEFAULT_QUADRATURE_METHOD : method;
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
    const economics = createPlantEconomicsRelations({
        quadratureRelationId: "eq_load_quadrature_" + selectedMethod,
        periodDurationRelationId: "eq_load_period_duration",
        demandSumRelationId: "eq_load_demand_sum__node0"
    });
    return compileRelations([
        energyIntegral,
        ...quadrature,
        periodDuration,
        ...economics,
        ...createDemandHierarchyRelations(hierarchy)
    ]);
}
export const VARIABLE_LOADS_RELATIONS = createVariableLoadsRelations(commonQuadratureIntervalMultiple(), DEFAULT_DEMAND_HIERARCHY, "all");

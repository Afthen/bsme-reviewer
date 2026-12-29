/**
 * Canonical plant load, capacity, reserve, and coincident-demand identities.
 * Derivation references are supplied with the selected numerical integration relation.
 */
import { defineRelation } from "../../../core/knowledge/relation_builder.js";
export function createPlantEconomicsRelations({ quadratureRelationId = null, periodDurationRelationId = null, demandSumRelationId = null } = {}) {
    const actualEnergyRelationId = quadratureRelationId || "eq_pe_avg";
    const averageLoadDerivation = quadratureRelationId && periodDurationRelationId
        ? {
            title: "Divide the numerically integrated load energy by the elapsed sample period",
            nodes: [
                { id: "energy", equationId: actualEnergyRelationId },
                { id: "period", equationId: periodDurationRelationId },
                { id: "average", equationId: "eq_pe_avg" }
            ],
            edges: [
                { from: "energy", to: "average", operation: "supply actual energy from numerical integration" },
                { from: "period", to: "average", operation: "supply the complete elapsed load-profile period" }
            ]
        }
        : null;
    const diversityDerivation = demandSumRelationId
        ? {
            title: "Compare the sum of child individual peaks with the coincident parent peak",
            nodes: [
                { id: "sum", equationId: demandSumRelationId },
                { id: "coincident", equationId: "eq_pe_coincident_peak" },
                { id: "diversity", equationId: "eq_pe_df" }
            ],
            edges: [
                { from: "sum", to: "diversity", operation: "supply the sum of child maximum demands" },
                { from: "coincident", to: "diversity", operation: "supply the coincident parent maximum demand" }
            ]
        }
        : null;
    return Object.freeze([
        defineRelation({
            id: "eq_pe_lf",
            name: "Load Factor",
            canonicalTex: "LF=\\frac{P_{avg}}{P_{max}}",
            formula: "LF = Avg_Load / Max_Load"
        }),
        defineRelation({
            id: "eq_pe_avg",
            name: "Average Load from Integrated Energy over the Load Period",
            canonicalTex: "P_{avg}=\\frac{E_{actual}}{T}",
            formula: "Avg_Load = E_total / Hours_Period",
            ...(averageLoadDerivation ? { derivation: averageLoadDerivation } : {})
        }),
        defineRelation({
            id: "eq_pe_peak_from_lf",
            masteryId: "eq_pe_lf",
            name: "Peak Load from Average Load and Load Factor",
            canonicalTex: "P_{max}=\\frac{P_{avg}}{LF}",
            formula: "Max_Load = Avg_Load / LF"
        }),
        defineRelation({
            id: "eq_pe_max_energy",
            name: "Maximum Possible Energy during the Load Period",
            canonicalTex: "E_{max}=P_{capacity}T",
            formula: "E_max = Rated_Cap * Hours_Period"
        }),
        defineRelation({
            id: "eq_pe_cf_energy",
            masteryId: "eq_pe_cf",
            name: "Capacity Factor from Actual and Maximum Possible Energy",
            canonicalTex: "CF=\\frac{E_{actual}}{E_{max}}",
            formula: "CF = E_total / E_max",
            derivation: {
                title: "Compare integrated actual energy with constant full-capacity energy over the same period",
                nodes: [
                    { id: "actual", equationId: actualEnergyRelationId },
                    { id: "maximum", equationId: "eq_pe_max_energy" },
                    { id: "capacity", equationId: "eq_pe_cf_energy" }
                ],
                edges: [
                    { from: "actual", to: "capacity", operation: "use the integrated load-profile energy" },
                    { from: "maximum", to: "capacity", operation: "use rated capacity over the identical period" }
                ]
            }
        }),
        defineRelation({
            id: "eq_pe_cf_average",
            masteryId: "eq_pe_cf",
            name: "Capacity Factor from Average Load and Plant Capacity",
            canonicalTex: "CF=\\frac{P_{avg}}{P_{capacity}}",
            formula: "CF = Avg_Load / Rated_Cap",
            derivation: {
                title: "Express the energy ratio using average load",
                nodes: [
                    { id: "average", equationId: "eq_pe_avg" },
                    { id: "maximum", equationId: "eq_pe_max_energy" },
                    { id: "capacity", equationId: "eq_pe_cf_average" }
                ],
                edges: [
                    { from: "average", to: "capacity", operation: "replace actual energy divided by period with average load" },
                    { from: "maximum", to: "capacity", operation: "replace maximum energy divided by period with rated capacity" }
                ]
            }
        }),
        defineRelation({
            id: "eq_pe_coincident_peak",
            name: "Coincident Maximum Demand",
            canonicalTex: "P_{total,max}=P_{max}",
            formula: "P_total_max = Max_Load"
        }),
        defineRelation({
            id: "eq_pe_df",
            name: "Diversity Factor",
            canonicalTex: "DF=\\frac{P_{sum,max}}{P_{total,max}}",
            formula: "DF = Sum_Max_Loads / P_total_max",
            ...(diversityDerivation ? { derivation: diversityDerivation } : {})
        }),
        defineRelation({
            id: "eq_pe_rop",
            name: "Reserve Over Peak (Capacity Minus Peak Load)",
            canonicalTex: "ROP=P_{capacity}-P_{max}",
            formula: "ROP = Rated_Cap - Max_Load",
            derivation: {
                title: "Find reserve capacity after determining the system peak",
                nodes: [
                    { id: "peak", equationId: "eq_pe_peak_from_lf" },
                    { id: "reserve", equationId: "eq_pe_rop" }
                ],
                edges: [{
                        from: "peak",
                        to: "reserve",
                        operation: "subtract peak demand from plant capacity"
                    }]
            }
        }),
        defineRelation({
            id: "eq_pe_reserve_margin",
            name: "Reserve-to-Peak Ratio",
            canonicalTex: "RM=\\frac{ROP}{P_{max}}",
            formula: "Reserve_Margin = ROP / Max_Load"
        })
    ]);
}
export const PLANT_ECONOMICS_RELATIONS = createPlantEconomicsRelations();

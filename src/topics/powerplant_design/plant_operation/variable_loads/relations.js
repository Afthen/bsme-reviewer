/**
 * Variadic load-curve equations. Indexed identities and sum folds expand from
 * the requested interval count; there is no authored period ceiling.
 */
import { defineRelation, compileRelations } from "../../../../core/relation_builder.js";

export function createVariableLoadsRelations(count = 3) {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("Load-curve relations require a positive safe-integer interval count.");
  }
  const intervalNodes = Array.from({ length: count }, (_, i) => ({
    id: "period_" + (i + 1),
    equationId: "eq_load_interval_energy__" + (i + 1)
  }));
  const totalEdges = intervalNodes.map(node => ({
    from: node.id, to: "total", operation: "sum interval energy"
  }));

  return compileRelations([
    defineRelation({
      id: "eq_load_interval_energy",
      name: "Energy in Each Load Interval",
      canonicalTex: "E_i=P_it_i",
      formula: "E_i = P_i * t_i",
      indexed: true,
      count
    }),
    defineRelation({
      id: "eq_load_total_energy",
      name: "Total Energy from the Load Curve",
      canonicalTex: "E_{total}=E_1+E_2+\\\\dots+E_n",
      formula: "E_total = sum(E_i)",
      count,
      derivation: {
        title: "Sum the energy integral over every load interval",
        nodes: [...intervalNodes, { id: "total", equationId: "eq_load_total_energy" }],
        edges: totalEdges
      }
    }),
    defineRelation({
      id: "eq_load_total_time",
      name: "Total Load-Curve Duration",
      canonicalTex: "t_{total}=t_1+t_2+\\\\dots+t_n",
      formula: "t_total = sum(t_i)",
      count
    }),
    defineRelation({
      id: "eq_load_average",
      name: "Average Load from Generated Energy",
      canonicalTex: "P_{avg}=\\\\frac{E_{total}}{t_{total}}",
      formula: "P_avg = E_total / t_total",
      derivation: {
        title: "Divide total generated energy by the same operating interval",
        nodes: [
          { id: "energy", equationId: "eq_load_total_energy" },
          { id: "duration", equationId: "eq_load_total_time" },
          { id: "average", equationId: "eq_load_average" }
        ],
        edges: [
          { from: "energy", to: "average", operation: "divide by total duration" },
          { from: "duration", to: "average", operation: "define the averaging interval" }
        ]
      }
    }),
    defineRelation({
      id: "eq_load_factor", name: "Load Factor",
      canonicalTex: "LF=\\\\frac{P_{avg}}{P_{max}}",
      formula: "LF = P_avg / P_max"
    }),
    defineRelation({
      id: "eq_load_capacity_factor", name: "Capacity Factor",
      canonicalTex: "CF=\\\\frac{E_{total}}{P_{rated}t_{total}}",
      formula: "CF = E_total / (P_rated * t_total)"
    }),
    defineRelation({
      id: "eq_load_reserve", name: "Reserve Capacity",
      canonicalTex: "P_{reserve}=P_{rated}-P_{max}",
      formula: "P_reserve = P_rated - P_max"
    }),
    defineRelation({
      id: "eq_load_reserve_margin", name: "Reserve Margin",
      canonicalTex: "RM=\\\\frac{P_{reserve}}{P_{max}}",
      formula: "reserve_margin = P_reserve / P_max"
    }),
    defineRelation({
      id: "eq_load_demand_factor", name: "Demand Factor",
      canonicalTex: "DF_{demand}=\\\\frac{P_{max}}{P_{connected}}",
      formula: "demand_factor = P_max / P_connected"
    }),
    defineRelation({
      id: "eq_load_diversity_factor", name: "Diversity Factor",
      canonicalTex: "DF=\\\\frac{\\\\sum P_{max,i}}{P_{max}}",
      formula: "diversity_factor = sum_individual_max / P_max"
    })
  ], { count });
}
export const VARIABLE_LOADS_RELATIONS = createVariableLoadsRelations(3);

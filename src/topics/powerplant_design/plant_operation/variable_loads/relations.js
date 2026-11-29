/**
 * Variadic load-curve and demand-group equations plus canonical plant-economics identities.
 */
import { defineRelation, compileRelations } from "../../../../core/relation_builder.js";
import { PLANT_ECONOMICS_RELATIONS } from "../../common/plant_economics_relations.js";

export function createVariableLoadsRelations(count = 3, groupCount = 3) {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("Load-curve relations require a positive safe-integer interval count.");
  }
  if (!Number.isSafeInteger(groupCount) || groupCount < 1) {
    throw new RangeError("Demand-group relations require a positive safe-integer group count.");
  }
  const intervalNodes = Array.from({ length: count }, (_, i) => ({
    id: "period_" + (i + 1),
    equationId: "eq_load_interval_energy__" + (i + 1)
  }));

  const intervalEnergy = defineRelation({
    id: "eq_load_interval_energy",
    name: "Energy in Each Operating Interval",
    canonicalTex: "E_i=P_it_i",
    formula: "E_i = P_i * t_i",
    indexed: true,
    count
  });

  const totalEnergy = defineRelation({
    id: "eq_load_total_energy",
    name: "Total Energy from the Load Curve",
    canonicalTex: "E_{total}=E_1+E_2+\\dots+E_n",
    formula: "E_total = sum(E_i)",
    count,
    derivation: {
      title: "Sum the energy integral over every operating interval",
      nodes: [...intervalNodes, { id: "total", equationId: "eq_load_total_energy" }],
      edges: intervalNodes.map(node => ({
        from: node.id,
        to: "total",
        operation: "sum interval energy"
      }))
    }
  });

  const operatingHours = defineRelation({
    id: "eq_load_operating_hours",
    name: "Total Plant Operating Hours",
    canonicalTex: "t_{op}=t_1+t_2+\\dots+t_n",
    formula: "Hours_Op = sum(t_i)",
    count
  });

  const calendarHours = defineRelation({
    id: "eq_load_calendar_hours",
    name: "Calendar Period Including Downtime",
    canonicalTex: "t_{period}=t_{op}+t_{down}",
    formula: "Hours_Period = Hours_Op + Hours_Down",
    derivation: {
      title: "Reconcile operating time with the complete calendar period",
      nodes: [
        { id: "operating", equationId: "eq_load_operating_hours" },
        { id: "calendar", equationId: "eq_load_calendar_hours" }
      ],
      edges: [{
        from: "operating",
        to: "calendar",
        operation: "add explicitly accounted downtime"
      }]
    }
  });

  const individualPeakSum = defineRelation({
    id: "eq_load_individual_peak_sum",
    name: "Sum of Individual Maximum Demands",
    canonicalTex: "P_{sum,max}=\\\\sum_{i=1}^{n}P_{max,i}",
    formula: "Sum_Max_Loads = sum(P_individual_max_i)",
    count: groupCount
  });

  return compileRelations([
    intervalEnergy,
    totalEnergy,
    operatingHours,
    calendarHours,
    individualPeakSum,
    ...PLANT_ECONOMICS_RELATIONS
  ], { count });
}

export const VARIABLE_LOADS_RELATIONS = createVariableLoadsRelations(3, 3);

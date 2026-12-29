/**
 * src/topics/powerplant_design/common/physical_relations.js
 * Canonical physical identities shared by equipment topics when the governing law is identical.
 */
import { defineRelation } from "../../../core/knowledge/relation_builder.js";
import type { CompiledRelation, RelationSpec } from "../../../core/knowledge/relation_builder.js";

function defineSingleRelation(spec: RelationSpec): CompiledRelation {
  const result = defineRelation(spec, { count: 1 });
  if (Array.isArray(result)) {
    if (result.length !== 1 || !result[0]) {
      throw new TypeError(`Shared physical relation [${spec.id}] must compile to exactly one relation.`);
    }
    return result[0];
  }
  return result;
}

export const PP_FUEL_ENERGY_RATE = defineSingleRelation({
  id: "eq_base_powerplant_fuel_energy_rate",
  name: "Fuel Energy Input Rate",
  kind: "energy-input",
  canonicalTex: "\\dot Q_f = \\dot m_f HV",
  formula: "Q_f = m_f * HV"
});

export const PP_FLOW_ENERGY_RATE = defineSingleRelation({
  id: "eq_base_powerplant_flow_energy_rate",
  name: "Steady-Flow Enthalpy-Rate Change",
  kind: "energy-balance",
  canonicalTex: "\\dot Q_{flow} = \\dot m_{flow}(h_{out}-h_{in})",
  formula: "Q_flow = m_flow * (h_out - h_in)"
});

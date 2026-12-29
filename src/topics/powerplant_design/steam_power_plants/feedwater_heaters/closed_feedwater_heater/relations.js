/**
 * Closed feedwater-heater energy transfer retains separate steam and water streams.
 */
import { defineRelation } from "@core/knowledge/relation_builder.js";
import { PP_FLOW_ENERGY_RATE } from "@topics/powerplant_design/common/physical_relations.js";
export const CLOSED_FEEDWATER_RELATIONS = Object.freeze([
    PP_FLOW_ENERGY_RATE,
    defineRelation({
        id: "eq_closed_fwh_heat_balance", name: "Closed Heater Heat Balance",
        canonicalTex: "\\dot m_b(h_b-h_d)=\\dot Q_{flow}",
        formula: "m_bleed * (h_bleed - h_drain) = Q_flow",
        derivation: { title: "Match extraction-steam heat release to feedwater enthalpy-rate increase",
            nodes: [{ id: "feedwater", equationId: "eq_base_powerplant_flow_energy_rate" },
                { id: "heater", equationId: "eq_closed_fwh_heat_balance" }],
            edges: [{ from: "feedwater", to: "heater", operation: "equate feedwater heat gain to steam-side heat release" }] }
    }),
    defineRelation({ id: "eq_closed_fwh_drain_mass", name: "Closed Heater Steam-Side Mass Balance",
        canonicalTex: "\\dot m_d=\\dot m_b", formula: "m_drain = m_bleed" }),
    defineRelation({ id: "eq_closed_fwh_extraction_ratio", name: "Closed Heater Extraction-to-Feedwater Ratio",
        canonicalTex: "y=\\frac{\\dot m_b}{\\dot m_{flow}}", formula: "extraction_ratio = m_bleed / m_flow" })
]);

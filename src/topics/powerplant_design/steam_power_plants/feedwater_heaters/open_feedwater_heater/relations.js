/**
 * Open feedwater-heater mixing mass and energy balances.
 */
import { defineRelation } from "../../../../../core/knowledge/relation_builder.js";
export const OPEN_FEEDWATER_RELATIONS = Object.freeze([
    defineRelation({
        id: "eq_open_fwh_mass_balance", name: "Open Heater Mass Balance",
        canonicalTex: "\\dot m_{out}=\\dot m_{fw}+\\dot m_b",
        formula: "m_out = m_fw + m_bleed"
    }),
    defineRelation({
        id: "eq_open_fwh_energy_balance", name: "Open Heater Mixing Energy Balance",
        canonicalTex: "\\dot m_{fw}h_{fw,in}+\\dot m_bh_b=\\dot m_{out}h_{out}",
        formula: "m_fw * h_fw_in + m_bleed * h_bleed = m_out * h_out",
        derivation: { title: "Apply the steady-flow first law to the adiabatic mixing chamber",
            nodes: [{ id: "mass", equationId: "eq_open_fwh_mass_balance" },
                { id: "energy", equationId: "eq_open_fwh_energy_balance" }],
            edges: [{ from: "mass", to: "energy", operation: "use the mixing control-volume mass rates" }] }
    }),
    defineRelation({
        id: "eq_open_fwh_extraction_fraction", name: "Open Heater Extraction Fraction",
        canonicalTex: "y=\\frac{\\dot m_b}{\\dot m_{out}}",
        formula: "y = m_bleed / m_out",
        derivation: { title: "Normalize extracted steam flow by the mixed outlet flow",
            nodes: [{ id: "mass", equationId: "eq_open_fwh_mass_balance" },
                { id: "fraction", equationId: "eq_open_fwh_extraction_fraction" }],
            edges: [{ from: "mass", to: "fraction", operation: "use total mixed outlet flow" }] }
    })
]);

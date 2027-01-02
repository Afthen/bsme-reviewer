import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_evap_heat",
    name: "Evaporator Heat Absorption",
    canonicalTex: "Q_L=\\dot m_{ref}(h_{out}-h_{in})",
    formula: "Q_L = m_ref * (h_out - h_in)",
    ...systemUnitVariants("Q_L = m_ref * (h_out - h_in)", {"m_ref": "kg/s", "h_in": "kJ/kg", "h_out": "kJ/kg", "Q_L": "kW"}, {"m_ref": "lb_m/s", "h_in": "Btu/lb_m", "h_out": "Btu/lb_m", "Q_L": "Btu/s"})
  }),
  defineRelation({
    id: "eq_refrig_evap_tonnage",
    name: "Evaporator Tonnage",
    canonicalTex: "TR=\\frac{Q_L}{Q_{ton}}",
    formula: "TR = Q_L / Q_ton",
    ...systemUnitVariants("TR = Q_L / Q_ton", {"Q_L": "kW", "Q_ton": "kW", "TR": "dimless"}, {"Q_L": "Btu/s", "Q_ton": "Btu/s", "TR": "dimless"})
  }),
]);

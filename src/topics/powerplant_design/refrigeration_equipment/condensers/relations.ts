import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_cond_heat_rejection",
    name: "Condenser Heat Rejection",
    canonicalTex: "Q_H=Q_L+W_{in}",
    formula: "Q_H = Q_L + W_in",
    ...systemUnitVariants("Q_H = Q_L + W_in", {"Q_L": "kW", "W_in": "kW", "Q_H": "kW"}, {"Q_L": "Btu/s", "W_in": "Btu/s", "Q_H": "Btu/s"})
  }),
  defineRelation({
    id: "eq_refrig_cond_water_flow",
    name: "Condenser Cooling-Water Flow",
    canonicalTex: "Q_H=\\dot m_w c_{p,w}\\Delta T_w",
    formula: "Q_H = m_w * cp_w * dT_w",
    ...systemUnitVariants("Q_H = m_w * cp_w * dT_w", {"Q_H": "kW", "m_w": "kg/s", "cp_w": "kJ/kg-\u0394K", "dT_w": "\u0394K"}, {"Q_H": "Btu/s", "m_w": "lb_m/s", "cp_w": "Btu/(lb_m*\u0394\u00b0F)", "dT_w": "\u0394\u00b0F"})
  }),
]);

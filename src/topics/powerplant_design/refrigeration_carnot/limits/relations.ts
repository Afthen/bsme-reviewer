import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_carnot_limit_cop",
    name: "Maximum COP Limit",
    canonicalTex: "COP_{max}=\\frac{T_L}{T_H-T_L}",
    formula: "COP_max = T_L / (T_H - T_L)",
    ...systemUnitVariants("COP_max = T_L / (T_H - T_L)", {"T_L": "K", "T_H": "K", "COP_max": "dimless"}, {"T_L": "\u00b0R", "T_H": "\u00b0R", "COP_max": "dimless"})
  }),
  defineRelation({
    id: "eq_refrig_carnot_min_work",
    name: "Minimum Work from Carnot COP",
    canonicalTex: "W_{min}=\\frac{Q_L}{COP_{max}}",
    formula: "W_min = Q_L / COP_max",
    ...systemUnitVariants("W_min = Q_L / COP_max", {"COP_max": "dimless", "Q_L": "kW", "W_min": "kW"}, {"COP_max": "dimless", "Q_L": "Btu/s", "W_min": "Btu/s"})
  }),
]);

import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_carnot_cop",
    name: "Carnot Refrigeration COP",
    canonicalTex: "COP_R=\\frac{T_L}{T_H-T_L}",
    formula: "COP_R = T_L / (T_H - T_L)",
    ...systemUnitVariants("COP_R = T_L / (T_H - T_L)", {"T_L": "K", "T_H": "K", "COP_R": "dimless"}, {"T_L": "\u00b0R", "T_H": "\u00b0R", "COP_R": "dimless"})
  }),
  defineRelation({
    id: "eq_refrig_carnot_hp",
    name: "Carnot Heat Pump COP",
    canonicalTex: "COP_{HP}=\\frac{T_H}{T_H-T_L}",
    formula: "COP_HP = T_H / (T_H - T_L)",
    ...systemUnitVariants("COP_HP = T_H / (T_H - T_L)", {"T_L": "K", "T_H": "K", "COP_HP": "dimless"}, {"T_L": "\u00b0R", "T_H": "\u00b0R", "COP_HP": "dimless"})
  }),
 ]);

import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_carnot_lift",
    name: "Temperature Lift",
    canonicalTex: "\\Delta T=T_H-T_L",
    formula: "dT = T_H - T_L",
    ...systemUnitVariants("dT = T_H - T_L", {"T_L": "K", "T_H": "K", "dT": "\u0394K"}, {"T_L": "\u00b0R", "T_H": "\u00b0R", "dT": "\u0394\u00b0F"})
  }),
  defineRelation({
    id: "eq_refrig_carnot_temp_cop",
    name: "Carnot COP from Temperature Lift",
    canonicalTex: "COP_R=\\frac{T_L}{\\Delta T}",
    formula: "COP_R = T_L / dT",
    ...systemUnitVariants("COP_R = T_L / dT", {"T_L": "K", "dT": "\u0394K", "COP_R": "dimless"}, {"T_L": "\u00b0R", "dT": "\u0394\u00b0F", "COP_R": "dimless"})
  }),
]);

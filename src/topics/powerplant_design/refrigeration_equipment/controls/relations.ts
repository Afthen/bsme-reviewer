import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_control_superheat",
    name: "Thermostatic Expansion Valve Superheat",
    canonicalTex: "SH=T_{out}-T_{sat}",
    formula: "SH = T_out - T_sat",
    ...systemUnitVariants("SH = T_out - T_sat", {"T_out": "K", "T_sat": "K", "SH": "\u0394K"}, {"T_out": "\u00b0R", "T_sat": "\u00b0R", "SH": "\u0394\u00b0F"})
  }),
]);

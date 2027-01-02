import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_table_lift",
    name: "Saturation Temperature Difference",
    canonicalTex: "\\Delta T=T_{high}-T_{low}",
    formula: "dT = T_high - T_low",
    ...systemUnitVariants("dT = T_high - T_low", {"T_low": "K", "T_high": "K", "dT": "\u0394K"}, {"T_low": "\u00b0R", "T_high": "\u00b0R", "dT": "\u0394\u00b0F"})
  }),
  defineRelation({
    id: "eq_refrig_table_pressure_ratio",
    name: "Saturation Pressure Ratio",
    canonicalTex: "P_{ratio}=\\frac{P_{high}}{P_{low}}",
    formula: "P_ratio = P_high / P_low",
    ...systemUnitVariants("P_ratio = P_high / P_low", {"P_low": "kPa", "P_high": "kPa", "P_ratio": "dimless"}, {"P_low": "psi", "P_high": "psi", "P_ratio": "dimless"})
  }),
]);

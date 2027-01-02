import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_actual_cop",
    name: "Actual Cycle COP",
    canonicalTex: "COP_{actual}=COP_{ideal}\\eta_c",
    formula: "COP_actual = COP_ideal * eta_c",
    ...systemUnitVariants("COP_actual = COP_ideal * eta_c", {"COP_ideal": "dimless", "eta_c": "dimless", "COP_actual": "dimless"}, {"COP_ideal": "dimless", "eta_c": "dimless", "COP_actual": "dimless"})
  }),
  defineRelation({
    id: "eq_refrig_actual_work",
    name: "Actual Compressor Work",
    canonicalTex: "W_{actual}=\\frac{W_{ideal}}{\\eta_c}",
    formula: "W_actual = W_ideal / eta_c",
    ...systemUnitVariants("W_actual = W_ideal / eta_c", {"eta_c": "dimless", "W_ideal": "kW", "W_actual": "kW"}, {"eta_c": "dimless", "W_ideal": "Btu/s", "W_actual": "Btu/s"})
  }),
]);

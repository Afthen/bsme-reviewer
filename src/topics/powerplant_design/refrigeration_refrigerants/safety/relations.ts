import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_safety_co2e",
    name: "Carbon-Dioxide-Equivalent Mass",
    canonicalTex: "m_{CO2e}=m_{ref}GWP",
    formula: "m_CO2e = m_ref * GWP",
    ...systemUnitVariants("m_CO2e = m_ref * GWP", {"m_ref": "kg", "GWP": "dimless", "m_CO2e": "kg"}, {"m_ref": "lb_m", "GWP": "dimless", "m_CO2e": "lb_m"})
  }),
]);

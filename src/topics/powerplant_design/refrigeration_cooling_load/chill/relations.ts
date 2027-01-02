import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_chill_sensible",
    name: "Sensible Cooling Load",
    canonicalTex: "Q=\\dot m c_p \\Delta T",
    formula: "Q = m * cp * dT",
    ...systemUnitVariants("Q = m * cp * dT", {"m": "kg/s", "cp": "kJ/kg-\u0394K", "dT": "\u0394K", "Q": "kW"}, {"m": "lb_m/s", "cp": "Btu/(lb_m*\u0394\u00b0F)", "dT": "\u0394\u00b0F", "Q": "Btu/s"})
  }),
  defineRelation({
    id: "eq_refrig_chill_tonnage",
    name: "Cooling Load Tonnage",
    canonicalTex: "TR=\\frac{Q}{Q_{ton}}",
    formula: "TR = Q / Q_ton",
    ...systemUnitVariants("TR = Q / Q_ton", {"Q": "kW", "Q_ton": "kW", "TR": "dimless"}, {"Q": "Btu/s", "Q_ton": "Btu/s", "TR": "dimless"})
  }),
]);

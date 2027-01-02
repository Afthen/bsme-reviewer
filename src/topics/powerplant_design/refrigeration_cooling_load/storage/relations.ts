import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_storage_load",
    name: "Cold Storage Product Load",
    canonicalTex: "Q=\\frac{m c_p \\Delta T}{t}",
    formula: "Q = (m * cp * dT) / t",
    ...systemUnitVariants("Q = (m * cp * dT) / t", {"m": "kg", "cp": "kJ/kg-\u0394K", "dT": "\u0394K", "t": "s", "Q": "kW"}, {"m": "lb_m", "cp": "Btu/(lb_m*\u0394\u00b0F)", "dT": "\u0394\u00b0F", "t": "s", "Q": "Btu/s"})
  }),
  defineRelation({
    id: "eq_refrig_storage_tonnage",
    name: "Cold Storage Load Tonnage",
    canonicalTex: "TR=\\frac{Q}{Q_{ton}}",
    formula: "TR = Q / Q_ton",
    ...systemUnitVariants("TR = Q / Q_ton", {"Q": "kW", "Q_ton": "kW", "TR": "dimless"}, {"Q": "Btu/s", "Q_ton": "Btu/s", "TR": "dimless"})
  }),
]);

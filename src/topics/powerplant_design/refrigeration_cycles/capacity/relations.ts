import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_cycles_capacity",
    name: "Refrigeration Capacity from Enthalpy Change",
    canonicalTex: "Q_L=\\dot m(h_1-h_4)",
    formula: "Q_L = m * (h1 - h4)",
    ...systemUnitVariants("Q_L = m * (h1 - h4)", {"m": "kg/s", "h1": "kJ/kg", "h4": "kJ/kg", "Q_L": "kW"}, {"m": "lb_m/s", "h1": "Btu/lb_m", "h4": "Btu/lb_m", "Q_L": "Btu/s"})
  }),
  defineRelation({
    id: "eq_refrig_cycles_tonnage",
    name: "Refrigeration Tonnage",
    canonicalTex: "TR=\\frac{Q_L}{Q_{ton}}",
    formula: "TR = Q_L / Q_ton",
    ...systemUnitVariants("TR = Q_L / Q_ton", {"Q_L": "kW", "Q_ton": "kW", "TR": "dimless"}, {"Q_L": "Btu/s", "Q_ton": "Btu/s", "TR": "dimless"})
  }),
]);

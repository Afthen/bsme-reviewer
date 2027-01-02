import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_ice_latent",
    name: "Ice Plant Latent Load",
    canonicalTex: "Q=\\frac{m h_{fg}}{t}",
    formula: "Q = (m * h_fg) / t",
    ...systemUnitVariants("Q = (m * h_fg) / t", {"m": "kg", "h_fg": "kJ/kg", "t": "s", "Q": "kW"}, {"m": "lb_m", "h_fg": "Btu/lb_m", "t": "s", "Q": "Btu/s"})
  }),
  defineRelation({
    id: "eq_refrig_ice_tonnage",
    name: "Ice Plant Tonnage",
    canonicalTex: "TR=\\frac{Q}{Q_{ton}}",
    formula: "TR = Q / Q_ton",
    ...systemUnitVariants("TR = Q / Q_ton", {"Q": "kW", "Q_ton": "kW", "TR": "dimless"}, {"Q": "Btu/s", "Q_ton": "Btu/s", "TR": "dimless"})
  }),
]);

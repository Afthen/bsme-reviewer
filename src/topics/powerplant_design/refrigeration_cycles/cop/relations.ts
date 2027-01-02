import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";

export const RELS = Object.freeze([
  defineRelation({
    id: "eq_refrig_cycles_cop_r",
    name: "Refrigeration Coefficient of Performance",
    canonicalTex: "COP_R=\\frac{Q_L}{W_{in}}",
    formula: "COP_R = Q_L / W_in",
    ...systemUnitVariants("COP_R = Q_L / W_in", {"Q_L": "kW", "W_in": "kW", "COP_R": "dimless"}, {"Q_L": "Btu/s", "W_in": "Btu/s", "COP_R": "dimless"})
  }),
  defineRelation({
    id: "eq_refrig_cycles_condenser_heat",
    name: "Condenser Heat Rejection",
    canonicalTex: "Q_H=Q_L+W_{in}",
    formula: "Q_H = Q_L + W_in",
    ...systemUnitVariants("Q_H = Q_L + W_in", {"Q_L": "kW", "W_in": "kW", "Q_H": "kW"}, {"Q_L": "Btu/s", "W_in": "Btu/s", "Q_H": "Btu/s"})
  }),
  defineRelation({
    id: "eq_refrig_cycles_cop_hp",
    name: "Heat Pump Coefficient of Performance",
    canonicalTex: "COP_{HP}=\\frac{Q_H}{W_{in}}",
    formula: "COP_HP = Q_H / W_in",
    ...systemUnitVariants("COP_HP = Q_H / W_in", {"W_in": "kW", "Q_H": "kW", "COP_HP": "dimless"}, {"W_in": "Btu/s", "Q_H": "Btu/s", "COP_HP": "dimless"})
  }),
]);

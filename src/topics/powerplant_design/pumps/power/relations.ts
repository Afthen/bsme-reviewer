import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_pump_water_power", name: "Water Power", canonicalTex: "P_w = rho g Q H", formula: "P_w = rho * g * Q * H" }),
  defineRelation({ id: "eq_pump_brake_power", name: "Brake Power", canonicalTex: "P_b = P_w / eta", formula: "P_b = P_w / eta" })
]);
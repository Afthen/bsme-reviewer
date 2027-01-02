import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_npsh", name: "Available NPSH", canonicalTex: "NPSH_A = (p_atm - p_v)/(rho g) + z - h_f", formula: "NPSH_A = (p_atm - p_v) / (rho * g) + z - h_f" })
]);
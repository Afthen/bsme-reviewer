import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_cond", name: "Conduction", canonicalTex: "Q = k A dT / L", formula: "Q = k * A * dT / L" })
]);
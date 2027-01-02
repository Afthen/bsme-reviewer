import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_belt_cap", name: "Belt Conveyor Capacity", canonicalTex: "Q = 3600 A v rho", formula: "Q = 3600 * A * v * rho" })
]);
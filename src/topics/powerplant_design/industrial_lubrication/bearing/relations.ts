import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_bearing_pressure", name: "Bearing Pressure", canonicalTex: "p = W/(L d)", formula: "p = W / (L * d)" })
]);
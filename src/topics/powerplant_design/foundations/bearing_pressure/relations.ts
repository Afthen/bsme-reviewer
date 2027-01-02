import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_found_bearing", name: "Foundation Bearing Pressure", canonicalTex: "p = W/A", formula: "p = W / A" })
]);
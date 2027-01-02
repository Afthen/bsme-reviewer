import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_fan_air_power", name: "Fan Air Power", canonicalTex: "P = Q dp / eta", formula: "P = Q * dp / eta" })
]);
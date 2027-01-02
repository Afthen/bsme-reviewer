import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_comp_polytropic", name: "Polytropic Work", canonicalTex: "w = [n/(n-1)] R T1 [(p2/p1)^((n-1)/n)-1]", formula: "w = (n / (n - 1)) * R * T1 * ((p2 / p1) ** ((n - 1) / n) - 1)" })
]);
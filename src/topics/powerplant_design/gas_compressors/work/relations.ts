import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_comp_isothermal", name: "Isothermal Work", canonicalTex: "w = R T ln(p2/p1)", formula: "w = R * T * ln(p2 / p1)" })
]);
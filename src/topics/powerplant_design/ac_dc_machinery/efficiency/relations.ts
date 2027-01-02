import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_machine_eff", name: "Machine Efficiency", canonicalTex: "eta = P_out / P_in", formula: "eta = P_out / P_in" })
]);
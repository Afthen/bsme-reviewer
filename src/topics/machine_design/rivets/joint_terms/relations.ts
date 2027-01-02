import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RIVETS_JOINT_TERMS_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_rivet_efficiency", name: "Rivet Joint Efficiency", canonicalTex: "\\eta=\\frac{P_j}{P_s}", formula: "eta = P_j / P_s" })
]);

import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_comp_vol_eff", name: "Volumetric Efficiency", canonicalTex: "eta_v = 1 + c - c (p2/p1)^(1/n)", formula: "eta_v = 1 + c - c * (p2 / p1) ** (1 / n)" })
]);
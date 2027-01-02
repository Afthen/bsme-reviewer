import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_lmtd", name: "LMTD", canonicalTex: "LMTD = (dT1 - dT2)/ln(dT1/dT2)", formula: "LMTD = (dT1 - dT2) / ln(dT1 / dT2)" }),
  defineRelation({ id: "eq_q_lmtd", name: "Heat Rate from LMTD", canonicalTex: "Q = U A LMTD", formula: "Q = U * A * LMTD" })
]);
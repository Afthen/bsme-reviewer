import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_fan_law_Q", name: "Fan Law Flow", canonicalTex: "Q2/Q1 = N2/N1", formula: "Q2 = Q1 * (N2 / N1)" }),
  defineRelation({ id: "eq_fan_law_H", name: "Fan Law Head", canonicalTex: "H2/H1 = (N2/N1)^2", formula: "H2 = H1 * (N2 / N1)^2" }),
  defineRelation({ id: "eq_fan_law_P", name: "Fan Law Power", canonicalTex: "P2/P1 = (N2/N1)^3", formula: "P2 = P1 * (N2 / N1)^3" })
]);
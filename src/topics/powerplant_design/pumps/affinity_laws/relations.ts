import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_pump_affinity_q", name: "Affinity Law Flow", canonicalTex: "Q2/Q1 = N2/N1", formula: "Q2 = Q1 * (N2 / N1)" }),
  defineRelation({ id: "eq_pump_affinity_h", name: "Affinity Law Head", canonicalTex: "H2/H1 = (N2/N1)^2", formula: "H2 = H1 * (N2 / N1) * (N2 / N1)" }),
  defineRelation({ id: "eq_pump_affinity_p", name: "Affinity Law Power", canonicalTex: "P2/P1 = (N2/N1)^3", formula: "P2 = P1 * (N2 / N1) * (N2 / N1) * (N2 / N1)" })
]);
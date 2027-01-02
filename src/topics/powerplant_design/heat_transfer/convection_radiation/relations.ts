import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_conv", name: "Convection", canonicalTex: "Q = h A dT", formula: "Qconv = h * A * dT" }),
  defineRelation({ id: "eq_rad", name: "Radiation", canonicalTex: "Q = eps sigma A (T1^4 - T2^4)", formula: "Qrad = eps * sigma * A * (T1 ** 4 - T2 ** 4 + 0.001)" })
]);
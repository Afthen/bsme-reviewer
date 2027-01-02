import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RIVETS_SHEAR_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_rivet_shear", name: "Rivet Shear Stress", canonicalTex: "\\tau=\\frac{4F}{n\\pi d^2}", formula: "tau = 4 * F / (n * 3.141592653589793 * d * d)", classification: "empirical", requiredUnits: { F: "N", n: "dimless", d: "mm", tau: "MPa" } })
]);

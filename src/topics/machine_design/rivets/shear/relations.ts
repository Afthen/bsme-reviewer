import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RIVETS_SHEAR_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_rivet_shear", name: "Rivet Shear Stress", canonicalTex: "\\tau=\\frac{F}{n A}", formula: "tau = F / (n * A)", classification: "empirical", requiredUnits: { F: "N", n: "dimless", d: "mm", tau: "MPa" } })
]);

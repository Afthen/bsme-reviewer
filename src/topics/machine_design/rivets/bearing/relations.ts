import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RIVETS_BEARING_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_rivet_bearing", name: "Rivet Bearing Stress", canonicalTex: "\\sigma_b=\\frac{F}{n d t}", formula: "sigmab = F / (n * d * t)", classification: "empirical", requiredUnits: { F: "N", n: "dimless", d: "mm", t: "mm", sigmab: "MPa" } })
]);

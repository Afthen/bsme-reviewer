import { defineRelation } from "@core/knowledge/relation_builder.js";
export const BELTS_CHAINS_CHAIN_DRIVE_RELATIONS: readonly unknown[] = Object.freeze([
  defineRelation({ id: "eq_chain_speed", name: "Chain Speed", canonicalTex: "v=\\frac{p z n}{60000}", formula: "v = p * z * n / 60000", classification: "empirical", requiredUnits: { p: "mm", z: "dimless", n: "rpm", v: "m/s" } })
]);

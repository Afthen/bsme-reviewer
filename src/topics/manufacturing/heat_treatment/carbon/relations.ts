import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_high_carbon_limit",
  name: "High-Carbon Limit",
  canonicalTex: "limit = 0.006 * k",
  formula: "limit = 0.006 * k",
  variants: {
    SI: { formula: "limit = 0.006 * k" },
    US: { formula: "limit = 0.006 * k" }
  }
}),
]);

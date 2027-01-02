import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_high_carbon_limit",
  name: "High-Carbon Limit",
  canonicalTex: "limit = 0.60",
  formula: "limit = 0.60",
  variants: {
    SI: { formula: "limit = 0.60" },
    US: { formula: "limit = 0.60" }
  }
}),
]);

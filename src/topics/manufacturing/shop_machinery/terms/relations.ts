import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_shop_machinery_terms_count",
  name: "Machine Tool Term Count",
  canonicalTex: "n = 4 * k",
  formula: "n = 4 * k",
  variants: {
    SI: { formula: "n = 4 * k" },
    US: { formula: "n = 4 * k" }
  }
}),
]);

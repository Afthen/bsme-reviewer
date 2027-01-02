import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_casting_solidification_ratio",
  name: "Solidification Time Ratio",
  canonicalTex: "ratio = (r2 / r1) ^ 2",
  formula: "ratio = (r2 / r1) ^ 2",
  variants: {
    SI: { formula: "ratio = (r2 / r1) ^ 2" },
    US: { formula: "ratio = (r2 / r1) ^ 2" }
  }
}),
]);

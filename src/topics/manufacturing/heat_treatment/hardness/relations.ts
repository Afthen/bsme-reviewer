import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_brinell_hardness",
  name: "Brinell Hardness",
  canonicalTex: "HB = 2 * F / (3.1415926535 * D * (D - (D * D - d * d) ** 0.5))",
  formula: "HB = 2 * F / (3.1415926535 * D * (D - (D * D - d * d) ** 0.5))",
  variants: {
    SI: { formula: "HB = 2 * F / (3.1415926535 * D * (D - (D * D - d * d) ** 0.5))" },
    US: { formula: "HB = 2 * F / (3.1415926535 * D * (D - (D * D - d * d) ** 0.5))" }
  }
}),
]);

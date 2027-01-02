import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_casting_pattern_length",
  name: "Pattern Length",
  canonicalTex: "L_p = L_part * (1 + s)",
  formula: "L_p = L_part * (1 + s)",
  variants: {
    SI: { formula: "L_p = L_part * (1 + s)" },
    US: { formula: "L_p = L_part * (1 + s)" }
  }
}),
]);

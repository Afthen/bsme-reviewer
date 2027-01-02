import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_micrometer_reading",
  name: "Micrometer Reading",
  canonicalTex: "reading = sleeve + thimble * 0.01",
  formula: "reading = sleeve + thimble * 0.01",
  variants: {
    SI: { formula: "reading = sleeve + thimble * 0.01" },
    US: { formula: "reading = sleeve + thimble * 0.01" }
  }
}),
]);

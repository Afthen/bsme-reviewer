import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_micrometer_reading",
  name: "Micrometer Reading",
  canonicalTex: "reading = sleeve + thimble * pitch",
  formula: "reading = sleeve + thimble * pitch",
  variants: {
    SI: { formula: "reading = sleeve + thimble * pitch" },
    US: { formula: "reading = sleeve + thimble * pitch" }
  }
}),
]);

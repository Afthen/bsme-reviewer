import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_bend_allowance",
  name: "Bend Allowance",
  canonicalTex: "BA = theta * (R + K * t)",
  formula: "BA = theta * (R + K * t)",
  variants: {
    SI: { formula: "BA = theta * (R + K * t)" },
    US: { formula: "BA = theta * (R + K * t)" }
  }
}),
]);

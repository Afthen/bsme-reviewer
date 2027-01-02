import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_bend_allowance",
  name: "Bend Allowance",
  canonicalTex: "BA = (3.1415926535 / 180) * theta * (R + K * t)",
  formula: "BA = (3.1415926535 / 180) * theta * (R + K * t)",
  variants: {
    SI: { formula: "BA = (3.1415926535 / 180) * theta * (R + K * t)" },
    US: { formula: "BA = (3.1415926535 / 180) * theta * (R + K * t)" }
  }
}),
]);

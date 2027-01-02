import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_welding_heat_input",
  name: "Arc Heat Input",
  canonicalTex: "H = V * I / v",
  formula: "H = V * I / v",
  variants: {
    SI: { formula: "H = V * I / v" },
    US: { formula: "H = V * I / v" }
  }
}),
]);

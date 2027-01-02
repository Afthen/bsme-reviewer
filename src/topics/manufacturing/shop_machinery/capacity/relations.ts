import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_cutting_speed",
  name: "Cutting Speed",
  canonicalTex: "v = 3.1415926535 * D * n / 1000",
  formula: "v = 3.1415926535 * D * n / 1000",
  ...systemUnitVariants("v = 3.1415926535 * D * n / 1000", {"D": "mm", "n": "rev/min", "v": "m/min"}, {"D": "mm", "n": "rev/min", "v": "m/min"}, "v = 3.1415926535 * D * n / 1000")
}),
defineRelation({
  id: "eq_press_margin",
  name: "Press Margin",
  canonicalTex: "margin = tonnage - F_blank",
  formula: "margin = tonnage - F_blank",
  variants: {
    SI: { formula: "margin = tonnage - F_blank" },
    US: { formula: "margin = tonnage - F_blank" }
  }
}),
]);

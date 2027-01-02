import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_rolling_reduction",
  name: "Percent Reduction",
  canonicalTex: "r = (t0 - tf) / t0",
  formula: "r = (t0 - tf) / t0",
  variants: {
    SI: { formula: "r = (t0 - tf) / t0" },
    US: { formula: "r = (t0 - tf) / t0" }
  }
}),
defineRelation({
  id: "eq_rolling_true_strain",
  name: "True Strain",
  canonicalTex: "eps = log(t0 / tf)",
  formula: "eps = log(t0 / tf)",
  variants: {
    SI: { formula: "eps = log(t0 / tf)" },
    US: { formula: "eps = log(t0 / tf)" }
  }
}),
]);

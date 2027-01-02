import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_forging_force",
  name: "Forging Force",
  canonicalTex: "F = sigma_f * A",
  formula: "F = sigma_f * A",
  ...systemUnitVariants("F = sigma_f * A", {"sigma_f": "MPa", "A": "mm^2", "F": "N"}, {"sigma_f": "MPa", "A": "mm^2", "F": "N"}, "F = sigma_f * A")
}),
]);

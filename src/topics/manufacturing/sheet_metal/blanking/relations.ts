import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_blanking_force",
  name: "Blanking Force",
  canonicalTex: "F = tau * L * t",
  formula: "F = tau * L * t",
  ...systemUnitVariants("F = tau * L * t", {"tau": "MPa", "L": "mm", "t": "mm", "F": "N"}, {"tau": "MPa", "L": "mm", "t": "mm", "F": "N"}, "F = tau * L * t")
}),
]);

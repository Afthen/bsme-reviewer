import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_extrusion_ratio",
  name: "Extrusion Ratio",
  canonicalTex: "R = A0 / Af",
  formula: "R = A0 / Af",
  variants: {
    SI: { formula: "R = A0 / Af" },
    US: { formula: "R = A0 / Af" }
  }
}),
defineRelation({
  id: "eq_extrusion_force",
  name: "Ideal Extrusion Force",
  canonicalTex: "F = A0 * k * log(R)",
  formula: "F = A0 * k * log(R)",
  ...systemUnitVariants("F = A0 * k * log(R)", {"A0": "mm^2", "k": "MPa", "R": "1", "F": "N"}, {"A0": "mm^2", "k": "MPa", "R": "1", "F": "N"}, "F = A0 * k * log(R)")
}),
]);

import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_welding_metal_mass",
  name: "Weld Metal Mass",
  canonicalTex: "m = A * L * rho / 1000",
  formula: "m = A * L * rho / 1000",
  ...systemUnitVariants("m = A * L * rho / 1000", {"A": "mm^2", "L": "mm", "rho": "g/cm^3", "m": "g"}, {"A": "mm^2", "L": "mm", "rho": "g/cm^3", "m": "g"}, "m = A * L * rho / 1000")
}),
defineRelation({
  id: "eq_welding_electrode_mass",
  name: "Electrode Mass",
  canonicalTex: "m_e = m / eta",
  formula: "m_e = m / eta",
  variants: {
    SI: { formula: "m_e = m / eta" },
    US: { formula: "m_e = m / eta" }
  }
}),
]);

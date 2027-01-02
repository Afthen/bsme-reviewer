import { defineRelation, systemUnitVariants } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
defineRelation({
  id: "eq_metrology_hole_tolerance",
  name: "Hole Tolerance",
  canonicalTex: "hole_tol = hole_max - hole_min",
  formula: "hole_tol = hole_max - hole_min",
  variants: {
    SI: { formula: "hole_tol = hole_max - hole_min" },
    US: { formula: "hole_tol = hole_max - hole_min" }
  }
}),
defineRelation({
  id: "eq_metrology_shaft_tolerance",
  name: "Shaft Tolerance",
  canonicalTex: "shaft_tol = shaft_max - shaft_min",
  formula: "shaft_tol = shaft_max - shaft_min",
  variants: {
    SI: { formula: "shaft_tol = shaft_max - shaft_min" },
    US: { formula: "shaft_tol = shaft_max - shaft_min" }
  }
}),
defineRelation({
  id: "eq_metrology_allowance",
  name: "Allowance",
  canonicalTex: "allowance = hole_min - shaft_max",
  formula: "allowance = hole_min - shaft_max",
  variants: {
    SI: { formula: "allowance = hole_min - shaft_max" },
    US: { formula: "allowance = hole_min - shaft_max" }
  }
}),
defineRelation({
  id: "eq_metrology_largest_clearance",
  name: "Largest Clearance",
  canonicalTex: "largest_clearance = hole_max - shaft_min",
  formula: "largest_clearance = hole_max - shaft_min",
  variants: {
    SI: { formula: "largest_clearance = hole_max - shaft_min" },
    US: { formula: "largest_clearance = hole_max - shaft_min" }
  }
}),
]);

/**
 * src/topics/machine_design/springs/cantilever_leaf/relations.js
 * Invertible Cantilever Leaf Spring relations (Video Problem 4).
 * Rectangular-section identities follow the exact area integrals:
 * I = n*b*t^3/12 and Z = I/(t/2). The lecture deflection relation remains
 * a separate physical path rather than silently changing its coefficient.
 */

import { defineRelation, compileRelations } from "../../../../core/relation_builder.js";
import { SPRING_BASE_RELATIONS } from "../common/relations.js";

export const CANTILEVER_LEAF_RELATIONS = compileRelations([
  ...SPRING_BASE_RELATIONS,
  defineRelation({
    id: "eq_cantilever_leaf_moment",
    name: "Cantilever Root Bending Moment",
    canonicalTex: "M = FL",
    formula: "M = F * L"
  }),
  defineRelation({
    id: "eq_cantilever_leaf_second_moment",
    name: "Stacked Leaf Second Moment of Area",
    canonicalTex: "I = \\frac{n b t^3}{12}",
    formula: "I = n_leaves * b * (t^3) / 12"
  }),
  defineRelation({
    id: "eq_cantilever_leaf_section_modulus",
    name: "Stacked Leaf Section Modulus",
    canonicalTex: "Z = \\frac{I}{t/2}",
    formula: "Z = I / (t / 2)"
  }),
  defineRelation({
    id: "eq_cantilever_leaf_stress_from_section",
    name: "Bending Stress from Moment and Section Modulus",
    canonicalTex: "S = \\frac{M}{Z}",
    formula: "S = M / Z"
  }),
  defineRelation({
    id: "eq_cantilever_leaf_deflection",
    name: "Cantilever Leaf Deflection",
    canonicalTex: "\\delta = \\frac{S L^2}{t E}",
    formula: "delta = (S * (L^2)) / (t * E)"
  }),
  defineRelation({
    id: "eq_cantilever_leaf_stress",
    name: "Cantilever Leaf Bending Stress",
    canonicalTex: "S = \\frac{6 F L}{n b t^2}",
    formula: "S = (6 * F * L) / (n_leaves * b * (t^2))"
  }),
]);

import type { RelationSpec } from "@core/knowledge/relation_builder.js";
/**
 * src/topics/machine_design/beams/cantilever_end_load_deflection/relations.js
 * Invertible relation for cantilever tip deflection under an end point load.
 * Formula from elementary beam theory (Euler-Bernoulli, slender prismatic beam, small deflection).
 */
export const CANTILEVER_RELATIONS = Object.freeze([
  {
    id: "cantilever-end-load-deflection",
    name: "Cantilever tip deflection under an end point load",
    canonicalTex: "\\delta = \\frac{P L^3}{3 E I}",
    baseFormula: "delta = P * L^3 / (3 * E * I)",
    nodes: ["delta", "P", "L", "E", "I"]
  }
] satisfies readonly RelationSpec[]);

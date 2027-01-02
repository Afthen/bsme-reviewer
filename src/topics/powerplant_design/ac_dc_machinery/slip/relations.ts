import type { RelationSpec } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  { id: "eq_ac_dc_machinery_slip", name: "Relation", canonicalTex: "y = x", baseFormula: "y = x", nodes: ["x","y"] }
] satisfies readonly RelationSpec[]);

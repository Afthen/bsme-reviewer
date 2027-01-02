import type { RelationSpec } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  { id: "eq_fans_blowers_fan_laws", name: "Relation", canonicalTex: "y = x", baseFormula: "y = x", nodes: ["x","y"] }
] satisfies readonly RelationSpec[]);

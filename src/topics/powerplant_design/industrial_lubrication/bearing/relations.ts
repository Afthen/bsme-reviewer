import type { RelationSpec } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  { id: "eq_industrial_lubrication_bearing", name: "Relation", canonicalTex: "y = x", baseFormula: "y = x", nodes: ["x","y"] }
] satisfies readonly RelationSpec[]);

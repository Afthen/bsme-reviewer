import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_dc_gen_emf", name: "DC Generator EMF", canonicalTex: "E = V + Ia Ra", formula: "E = V + Ia * Ra" })
]);
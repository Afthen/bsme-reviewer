import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_ppm_to_mgm3", name: "ppm to mg/m3", canonicalTex: "mg/m3 = ppm * MW / 24.45", formula: "C = ppm * MW / 24.45" }),
  defineRelation({ id: "eq_emission_rate", name: "Emission Rate", canonicalTex: "E = C Q / 1e6", formula: "E = C * Q / 1000000" })
]);
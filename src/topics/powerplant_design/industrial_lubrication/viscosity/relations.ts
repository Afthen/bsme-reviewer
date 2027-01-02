import { defineRelation } from "@core/knowledge/relation_builder.js";
export const RELS = Object.freeze([
  defineRelation({ id: "eq_viscosity", name: "Dynamic Viscosity", canonicalTex: "mu = nu rho", formula: "mu = nu * rho" })
]);
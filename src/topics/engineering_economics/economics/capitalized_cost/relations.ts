import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
export const ECONOMICSCAPITALIZEDCOST_RELATIONS = compileRelations([
  defineRelation({ id: "eq_econ_cc", name: "Capitalized Cost", canonicalTex: "CC = FC + A/i", formula: "CC = FC + A / i" })
]);

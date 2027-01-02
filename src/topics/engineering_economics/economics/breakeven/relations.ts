import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
export const ECONOMICSBREAKEVEN_RELATIONS = compileRelations([
  defineRelation({ id: "eq_econ_be", name: "Break-Even Quantity", canonicalTex: "Q = FC/(p-v)", formula: "Q = FC / (p - v)" })
]);

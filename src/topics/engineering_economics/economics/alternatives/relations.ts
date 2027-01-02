import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
export const ECONOMICSALTERNATIVES_RELATIONS = compileRelations([
  defineRelation({ id: "eq_econ_pw", name: "Present Worth", canonicalTex: "P = FC + A*(1-(1+i)^-n)/i", formula: "P = FC + A * (1 - (1+i)^(-n)) / i" })
]);

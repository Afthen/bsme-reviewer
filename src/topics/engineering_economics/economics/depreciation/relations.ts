import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
export const ECONOMICSDEPRECIATION_RELATIONS = compileRelations([
  defineRelation({ id: "eq_econ_sl", name: "Straight-Line Depreciation", canonicalTex: "d = (FC-SV)/n", formula: "d = (FC - SV) / n" })
]);

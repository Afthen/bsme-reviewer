import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";

export const ECONOMICSDEFERREDANNUITY_RELATIONS = compileRelations([
  defineRelation({
    id: "eq_econ_deferred_annuity",
    name: "Deferred Annuity Present Worth",
    canonicalTex: "P = A \\frac{1-(1+i)^{-n}}{i}(1+i)^{-d}",
    formula: "P = A * (1 - (1+i)^(-n)) / i * (1+i)^(-d)"
  })
]);

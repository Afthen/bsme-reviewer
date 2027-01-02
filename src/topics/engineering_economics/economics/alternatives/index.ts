import { ECONOMICSALTERNATIVES_VARS_DB } from "./schema.js";
import { ECONOMICSALTERNATIVES_RELATIONS } from "./relations.js";
import { createEconomicsAlternativesSystem } from "./system.js";
export const economics_alternativesTopic = Object.freeze({
  id: "economics_alternatives",
  title: "Alternatives by Present Worth",
  subject: "Engineering Economics",
  category: null,
  categoryPath: Object.freeze([]),
  varsDb: ECONOMICSALTERNATIVES_VARS_DB,
  equations: ECONOMICSALTERNATIVES_RELATIONS,
  createSystem: createEconomicsAlternativesSystem
});

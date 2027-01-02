import { ECONOMICSCAPITALIZEDCOST_VARS_DB } from "./schema.js";
import { ECONOMICSCAPITALIZEDCOST_RELATIONS } from "./relations.js";
import { createEconomicsCapitalizedCostSystem } from "./system.js";
export const economics_capitalized_costTopic = Object.freeze({
  id: "economics_capitalized_cost",
  title: "Capitalized Cost",
  subject: "Engineering Economics",
  category: null,
  categoryPath: Object.freeze([]),
  varsDb: ECONOMICSCAPITALIZEDCOST_VARS_DB,
  equations: ECONOMICSCAPITALIZEDCOST_RELATIONS,
  createSystem: createEconomicsCapitalizedCostSystem
});

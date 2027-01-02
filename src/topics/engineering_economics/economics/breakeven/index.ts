import { ECONOMICSBREAKEVEN_VARS_DB } from "./schema.js";
import { ECONOMICSBREAKEVEN_RELATIONS } from "./relations.js";
import { createEconomicsBreakevenSystem } from "./system.js";
export const economics_breakevenTopic = Object.freeze({
  id: "economics_breakeven",
  title: "Break-Even Analysis",
  subject: "Engineering Economics",
  category: null,
  categoryPath: Object.freeze([]),
  varsDb: ECONOMICSBREAKEVEN_VARS_DB,
  equations: ECONOMICSBREAKEVEN_RELATIONS,
  createSystem: createEconomicsBreakevenSystem
});

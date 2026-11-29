/**
 * Canonical leaf for load curves and generating-plant operating factors.
 */
import { VARIABLE_LOADS_VARS_DB } from "./schema.js";
import { VARIABLE_LOADS_RELATIONS } from "./relations.js";
import { createVariableLoadsSystem } from "./system.js";
export const variableLoadsTopic = Object.freeze({
  id: "powerplant_design_variable_loads",
  title: "Variable Loads and Plant Performance",
  subject: "Powerplant Design",
  category: "Plant Operation",
  categoryPath: Object.freeze(["Plant Operation"]),
  noun: "electrical generating plant with a time-varying load",
  varsDb: VARIABLE_LOADS_VARS_DB,
  equations: VARIABLE_LOADS_RELATIONS,
  createSystem: createVariableLoadsSystem
});

/**
 * Canonical variable-load topic. Load-curve length is sampled without a fixed ceiling.
 */
import { VARIABLE_LOADS_VARS_DB, createVariableLoadsVarsDb } from "./schema.js";
import { VARIABLE_LOADS_RELATIONS, createVariableLoadsRelations } from "./relations.js";
import { createVariableLoadsSystem } from "./system.js";

function sampleUnboundedSegmentCount() {
  const u = Math.random();
  return 2 + Math.floor(Math.log1p(-u) / Math.log(0.5));
}

export const variableLoadsTopic = Object.freeze({
  id: "powerplant_design_variable_loads",
  title: "Variable Loads and Plant Performance",
  subject: "Powerplant Design",
  category: "Plant Operation",
  categoryPath: Object.freeze(["Plant Operation"]),
  noun: "electrical generating plant with a time-varying load",
  varsDb: VARIABLE_LOADS_VARS_DB,
  equations: VARIABLE_LOADS_RELATIONS,
  createSystem: opts => createVariableLoadsSystem({ ...opts, count: 3 }),
  countRange: sampleUnboundedSegmentCount,
  instantiate: n => ({
    varsDb: createVariableLoadsVarsDb(n),
    equations: createVariableLoadsRelations(n),
    createSystem: opts => createVariableLoadsSystem({ ...opts, count: n })
  })
});

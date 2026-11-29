/**
 * Canonical variable-load topic. Sample count, quadrature method, and demand topology are composable.
 */
import {
  commonQuadratureIntervalMultiple,
  DEFAULT_QUADRATURE_METHOD,
  QUADRATURE_RULES
} from "../../../../core/numerical_quadrature.js";
import { DEFAULT_DEMAND_HIERARCHY } from "./demand_hierarchy/model.js";
import { VARIABLE_LOADS_VARS_DB, createVariableLoadsVarsDb } from "./schema.js";
import { VARIABLE_LOADS_RELATIONS, createVariableLoadsRelations } from "./relations.js";
import { createVariableLoadsSystem } from "./system.js";

function sampleUnboundedIntervalCount() {
  const u = Math.random();
  const positiveBlockCount = 1 + Math.floor(Math.log1p(-u) / Math.log(0.5));
  return commonQuadratureIntervalMultiple() * positiveBlockCount;
}

function sampleQuadratureMethod() {
  const methods = Object.keys(QUADRATURE_RULES);
  return methods[Math.floor(Math.random() * methods.length)];
}

export const variableLoadsTopic = Object.freeze({
  id: "powerplant_design_variable_loads",
  title: "Variable Loads and Plant Performance",
  subject: "Powerplant Design",
  category: "Plant Operation",
  categoryPath: Object.freeze(["Plant Operation"]),
  noun: "generating plant with a sampled time-varying electrical load and hierarchical demand",
  varsDb: VARIABLE_LOADS_VARS_DB,
  equations: VARIABLE_LOADS_RELATIONS,
  createSystem: opts => createVariableLoadsSystem({
    count: commonQuadratureIntervalMultiple(),
    method: DEFAULT_QUADRATURE_METHOD,
    hierarchy: DEFAULT_DEMAND_HIERARCHY,
    ...opts
  }),
  countRange: sampleUnboundedIntervalCount,
  instantiate: (
    count,
    method = sampleQuadratureMethod(),
    hierarchy = DEFAULT_DEMAND_HIERARCHY
  ) => ({
    intervalCount: count,
    quadratureMethod: method,
    varsDb: createVariableLoadsVarsDb(count, hierarchy),
    equations: createVariableLoadsRelations(count, hierarchy, method),
    createSystem: opts => createVariableLoadsSystem({
      ...opts,
      count,
      method: method === "all" ? DEFAULT_QUADRATURE_METHOD : method,
      hierarchy
    })
  })
});

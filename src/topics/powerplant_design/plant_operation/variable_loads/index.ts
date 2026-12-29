/**
 * Canonical variable-load topic. Sample count, quadrature method, and demand topology are composable.
 */
import {
  commonQuadratureIntervalMultiple,
  DEFAULT_QUADRATURE_METHOD,
  QUADRATURE_METHODS
} from "@core/physics/numerical_quadrature.js";
import type { QuadratureMethod } from "@core/physics/numerical_quadrature.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
import { DEFAULT_DEMAND_HIERARCHY } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import type { DemandNodeInput } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import { VARIABLE_LOADS_VARS_DB, createVariableLoadsVarsDb } from "@topics/powerplant_design/plant_operation/variable_loads/schema.js";
import { VARIABLE_LOADS_RELATIONS, createVariableLoadsRelations } from "@topics/powerplant_design/plant_operation/variable_loads/relations.js";
import { createVariableLoadsSystem } from "@topics/powerplant_design/plant_operation/variable_loads/system.js";

interface VariableLoadsFactoryOptions {
  readonly count?: number;
  readonly method?: QuadratureMethod;
  readonly hierarchy?: DemandNodeInput;
}

interface VariableLoadsSystemOverrides {
  readonly sys?: TopicSystem;
  readonly loadSamples?: readonly number[] | null;
  readonly timeStep?: number | null;
  readonly ratedCapacity?: number | null;
  readonly rng?: () => number;
}

function sampleUnboundedIntervalCount(rng: () => number = Math.random): number {
  const u = rng();
  const positiveBlockCount = 1 + Math.floor(Math.log1p(-u) / Math.log(0.5));
  return commonQuadratureIntervalMultiple() * positiveBlockCount;
}

function sampleQuadratureMethod(rng: () => number = Math.random): QuadratureMethod {
  const methods = QUADRATURE_METHODS;
  return methods[Math.floor(rng() * methods.length)] ?? DEFAULT_QUADRATURE_METHOD;
}

function createSystemFactory({ count, method, hierarchy }: VariableLoadsFactoryOptions) {
  return ({ sys, loadSamples, timeStep, ratedCapacity, rng = Math.random }: VariableLoadsSystemOverrides = {}): ProjectedTopicSystem =>
    createVariableLoadsSystem({
      sys,
      count,
      method,
      hierarchy,
      loadSamples,
      timeStep,
      ratedCapacity,
      rng
    });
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
  createSystem: createSystemFactory({
    count: commonQuadratureIntervalMultiple(),
    method: DEFAULT_QUADRATURE_METHOD,
    hierarchy: DEFAULT_DEMAND_HIERARCHY
  }),
  countRange: sampleUnboundedIntervalCount,
  instantiate: (
    count: number,
    method: QuadratureMethod | "all" = sampleQuadratureMethod(),
    hierarchy: DemandNodeInput = DEFAULT_DEMAND_HIERARCHY
  ) => ({
    intervalCount: count,
    quadratureMethod: method,
    varsDb: createVariableLoadsVarsDb(count, hierarchy),
    equations: createVariableLoadsRelations(count, hierarchy, method),
    createSystem: createSystemFactory({
      count,
      method: method === "all" ? DEFAULT_QUADRATURE_METHOD : method,
      hierarchy
    })
  })
});

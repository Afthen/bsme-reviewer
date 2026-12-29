/**
 * Canonical Wind Powerplant leaf: lecture equations, turbine operating limits, and sampled energy yield.
 */
import {
  commonQuadratureIntervalMultiple,
  DEFAULT_QUADRATURE_METHOD,
  QUADRATURE_METHODS
} from "@core/physics/numerical_quadrature.js";
import type { QuadratureMethod } from "@core/physics/numerical_quadrature.js";
import type { ProjectedTopicSystem } from "@core/knowledge/topic_system_projection.js";
import { createWindPowerVarsDb } from "@topics/powerplant_design/renewable_power_plants/wind_powerplant/schema.js";
import { createWindPowerRelations } from "@topics/powerplant_design/renewable_power_plants/wind_powerplant/relations.js";
import { createWindPowerSystem } from "@topics/powerplant_design/renewable_power_plants/wind_powerplant/system.js";
import type { WindPowerSystemOptions } from "@topics/powerplant_design/renewable_power_plants/wind_powerplant/system.js";
import { createWindPowerRecursiveSpatialView } from "@topics/powerplant_design/renewable_power_plants/wind_powerplant/spatial_composition.js";
import { WIND_POWERPLANT_CURRICULUM } from "@topics/powerplant_design/renewable_power_plants/wind_powerplant/curriculum.js";

function sampleIntervalCount(rng: () => number = Math.random): number {
  const u = rng();
  const blocks = 1 + Math.floor(Math.log1p(-u) / Math.log(0.5));
  return commonQuadratureIntervalMultiple() * blocks;
}

function sampleMethod(rng: () => number = Math.random): QuadratureMethod {
  const methods = QUADRATURE_METHODS;
  return methods[Math.floor(rng() * methods.length)] ?? DEFAULT_QUADRATURE_METHOD;
}

function createFactory(count: number, method: QuadratureMethod) {
  return ({ sys, ...options }: Omit<WindPowerSystemOptions, "count" | "method"> = {}): ProjectedTopicSystem => createWindPowerSystem({
    ...options, sys, count, method
  });
}

export const windPowerTopic = Object.freeze({
  id: "powerplant_design_wind_powerplant",
  title: "Wind Powerplant",
  subject: "Powerplant Design",
  category: "Renewable Power Plants",
  categoryPath: Object.freeze(["Renewable Power Plants"]),
  noun: "wind turbine and electrical generator",
  curriculum: WIND_POWERPLANT_CURRICULUM,
  varsDb: createWindPowerVarsDb(),
  equations: createWindPowerRelations(),
  createSystem: createFactory(12, DEFAULT_QUADRATURE_METHOD),
  createSpatialView: createWindPowerRecursiveSpatialView,
  countRange: sampleIntervalCount,
  instantiate: (count: number, method: QuadratureMethod = sampleMethod()) => ({
    intervalCount: count,
    quadratureMethod: method,
    varsDb: createWindPowerVarsDb(count),
    equations: createWindPowerRelations(count, method),
    createSystem: createFactory(count, method)
  })
});

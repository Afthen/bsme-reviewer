/**
 * Canonical Wind Powerplant leaf: lecture equations, turbine operating limits, and sampled energy yield.
 */
import {
  commonQuadratureIntervalMultiple,
  DEFAULT_QUADRATURE_METHOD,
  QUADRATURE_RULES
} from "../../../../core/numerical_quadrature.js";
import { createWindPowerVarsDb } from "./schema.js";
import { createWindPowerRelations } from "./relations.js";
import { createWindPowerSystem } from "./system.js";
import { createWindPowerRecursiveSpatialView } from "./spatial_composition.js";
import { WIND_POWERPLANT_CURRICULUM } from "./curriculum.js";

function sampleIntervalCount(rng = Math.random) {
  const u = rng();
  const blocks = 1 + Math.floor(Math.log1p(-u) / Math.log(0.5));
  return commonQuadratureIntervalMultiple() * blocks;
}

function sampleMethod(rng = Math.random) {
  const methods = Object.keys(QUADRATURE_RULES);
  return methods[Math.floor(rng() * methods.length)];
}

function createFactory(count, method) {
  return ({ sys, rng = Math.random, ...options } = {}) => createWindPowerSystem({
    ...options, sys, rng, count, method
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
  instantiate: (count, method = null, rng = Math.random) => {
    const resolvedMethod = method || sampleMethod(rng);
    return {
      intervalCount: count,
      quadratureMethod: resolvedMethod,
      varsDb: createWindPowerVarsDb(count),
      equations: createWindPowerRelations(count, resolvedMethod),
      createSystem: createFactory(count, resolvedMethod)
    };
  }
});

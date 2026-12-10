/**
 * Canonical leaf for photovoltaic array conversion, inverter limits, and energy yield.
 */
import { createSolarPvVarsDb } from "./schema.js";
import { createSolarPvRelations } from "./relations.js";
import { createSolarPvSystem } from "./system.js";
import {
  commonQuadratureIntervalMultiple,
  DEFAULT_QUADRATURE_METHOD,
  QUADRATURE_RULES
} from "../../../../core/numerical_quadrature.js";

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
  return ({ sys, rng = Math.random, ...options } = {}) => createSolarPvSystem({
    ...options, sys, rng, count, method
  });
}

export const solarPvTopic = Object.freeze({
  id: "powerplant_design_solar_photovoltaic",
  title: "Solar Photovoltaic Powerplant",
  subject: "Powerplant Design",
  category: "Renewable Power Plants",
  categoryPath: Object.freeze(["Renewable Power Plants"]),
  noun: "grid-connected solar photovoltaic array operating under a time-varying plane-of-array irradiance profile",
  varsDb: createSolarPvVarsDb(),
  equations: createSolarPvRelations(),
  createSystem: createFactory(12, DEFAULT_QUADRATURE_METHOD),
  countRange: sampleIntervalCount,
  instantiate: (count, method = null, rng = Math.random) => {
    const resolvedMethod = method || sampleMethod(rng);
    return {
      intervalCount: count,
      quadratureMethod: resolvedMethod,
      varsDb: createSolarPvVarsDb(count),
      equations: createSolarPvRelations(count, resolvedMethod),
      createSystem: createFactory(count, resolvedMethod)
    };
  }
});

/**
 * Canonical leaf for photovoltaic array conversion, inverter limits, and energy yield.
 */
import { createSolarPvVarsDb } from "./schema.js";
import { createSolarPvRelations } from "./relations.js";
import { createSolarPvSystem } from "./system.js";
import {
  DEFAULT_QUADRATURE_METHOD,
  QUADRATURE_RULES,
  sampleBoundedQuadratureIntervalCount
} from "../../../../core/numerical_quadrature.js";

function sampleMethod(rng = Math.random) {
  const methods = Object.keys(QUADRATURE_RULES);
  return methods[Math.floor(rng() * methods.length)];
}

function createFactory(count, method) {
  return ({ sys, ...options } = {}) => createSolarPvSystem({
    ...options, sys, count, method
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
  countRange: sampleBoundedQuadratureIntervalCount,
  instantiate: (count, method = sampleMethod()) => ({
    intervalCount: count,
    quadratureMethod: method,
    varsDb: createSolarPvVarsDb(count),
    equations: createSolarPvRelations(count, method),
    createSystem: createFactory(count, method)
  })
});

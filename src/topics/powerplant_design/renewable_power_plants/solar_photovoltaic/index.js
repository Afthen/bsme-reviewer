/**
 * Canonical leaf for photovoltaic array conversion, inverter limits, and energy yield.
 */
import { createSolarPvVarsDb } from "@topics/powerplant_design/renewable_power_plants/solar_photovoltaic/schema.js";
import { createSolarPvRelations } from "@topics/powerplant_design/renewable_power_plants/solar_photovoltaic/relations.js";
import { createSolarPvSystem } from "@topics/powerplant_design/renewable_power_plants/solar_photovoltaic/system.js";
import { commonQuadratureIntervalMultiple, DEFAULT_QUADRATURE_METHOD, QUADRATURE_METHODS } from "@core/physics/numerical_quadrature.js";
function sampleIntervalCount(rng = Math.random) {
    const u = rng();
    const blocks = 1 + Math.floor(Math.log1p(-u) / Math.log(0.5));
    return commonQuadratureIntervalMultiple() * blocks;
}
function sampleMethod(rng = Math.random) {
    const methods = QUADRATURE_METHODS;
    return methods[Math.floor(rng() * methods.length)] ?? DEFAULT_QUADRATURE_METHOD;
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
    countRange: sampleIntervalCount,
    instantiate: (count, method = sampleMethod()) => ({
        intervalCount: count,
        quadratureMethod: method,
        varsDb: createSolarPvVarsDb(count),
        equations: createSolarPvRelations(count, method),
        createSystem: createFactory(count, method)
    })
});

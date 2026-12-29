/**
 * src/topics/powerplant_design/diesel_cycle/index.js
 * Ideal air-standard Diesel cycle with full state point chain and cognitive fading.
 */
import { DIESEL_CYCLE_VARS_DB } from "@topics/powerplant_design/internal_combustion_engines/diesel_cycle/schema.js";
import { DIESEL_CYCLE_RELATIONS } from "@topics/powerplant_design/internal_combustion_engines/diesel_cycle/relations.js";
import { createDieselCycleSystem } from "@topics/powerplant_design/internal_combustion_engines/diesel_cycle/system.js";
import { createDieselCycleTvSpatialView } from "@topics/powerplant_design/internal_combustion_engines/diesel_cycle/diagram.js";
export const dieselCycleTopic = Object.freeze({
    id: "powerplant_design_diesel_cycle",
    title: "Diesel Cycle (Ideal)",
    subject: "Powerplant Design",
    category: "Internal Combustion Engines",
    categoryPath: Object.freeze(["Internal Combustion Engines"]),
    noun: "ideal air-standard Diesel cycle",
    modelClassification: "idealized-teaching-model",
    empiricalValidation: false,
    modelAssumptions: Object.freeze(["Air-standard ideal Diesel cycle with constant specific heats.", "k = 1.4, cp = 1.0062 kJ/(kg·K), and cv = 0.7186 kJ/(kg·K) are synthetic fixed exercise assumptions.", "Compression and cutoff ratios are sampled exercise inputs; results are not empirical engine-performance predictions."]),
    varsDb: DIESEL_CYCLE_VARS_DB,
    equations: DIESEL_CYCLE_RELATIONS,
    createSystem: createDieselCycleSystem,
    createSpatialView: createDieselCycleTvSpatialView
});

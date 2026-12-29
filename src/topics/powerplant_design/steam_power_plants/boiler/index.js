/**
 * Canonical topic leaf for boiler steam-generation and fuel performance.
 */
import { BOILER_VARS_DB } from "./schema.js";
import { BOILER_RELATIONS } from "./relations.js";
import { createBoilerSystem } from "./system.js";
import { createBoilerRecursiveSpatialView } from "./spatial_composition.js";
export const boilerTopic = Object.freeze({
    id: "powerplant_design_boiler",
    title: "Boiler Performance",
    subject: "Powerplant Design",
    category: "Steam Power Plants",
    categoryPath: Object.freeze(["Steam Power Plants"]),
    noun: "steam-generating boiler",
    varsDb: BOILER_VARS_DB,
    equations: BOILER_RELATIONS,
    createSystem: createBoilerSystem,
    createSpatialView: createBoilerRecursiveSpatialView
});

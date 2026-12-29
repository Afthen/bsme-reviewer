/**
 * Canonical leaf for the ideal air-standard Brayton cycle.
 */
import { IDEAL_BRAYTON_VARS_DB } from "./schema.js";
import { IDEAL_BRAYTON_RELATIONS } from "./relations.js";
import { createIdealBraytonSystem } from "./system.js";
import { createBraytonRecursiveSpatialView } from "./spatial_composition.js";
export const idealBraytonTopic = Object.freeze({
    id: "powerplant_design_brayton_ideal",
    title: "Ideal Brayton Cycle",
    subject: "Powerplant Design",
    category: "Gas Turbine Power Plants",
    categoryPath: Object.freeze(["Gas Turbine Power Plants"]),
    noun: "ideal air-standard gas-turbine cycle",
    varsDb: IDEAL_BRAYTON_VARS_DB,
    equations: IDEAL_BRAYTON_RELATIONS,
    createSystem: createIdealBraytonSystem,
    createSpatialView: createBraytonRecursiveSpatialView
});

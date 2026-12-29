/**
 * Canonical topic leaf for chimney natural draft and flue-gas resistance.
 */
import { CHIMNEY_VARS_DB } from "./schema.js";
import { CHIMNEY_RELATIONS } from "./relations.js";
import { createChimneySystem } from "./system.js";
import { createChimneyRecursiveSpatialView } from "./spatial_composition.js";
export const chimneyTopic = Object.freeze({
    id: "powerplant_design_chimney",
    title: "Chimney Draft",
    subject: "Powerplant Design",
    category: "Steam Power Plants",
    categoryPath: Object.freeze(["Steam Power Plants"]),
    noun: "natural-draft boiler chimney and flue-gas column",
    varsDb: CHIMNEY_VARS_DB,
    equations: CHIMNEY_RELATIONS,
    createSystem: createChimneySystem,
    createSpatialView: createChimneyRecursiveSpatialView
});

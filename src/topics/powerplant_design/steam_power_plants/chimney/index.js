/**
 * Canonical topic leaf for chimney natural draft and flue-gas resistance.
 */
import { CHIMNEY_VARS_DB } from "@topics/powerplant_design/steam_power_plants/chimney/schema.js";
import { CHIMNEY_RELATIONS } from "@topics/powerplant_design/steam_power_plants/chimney/relations.js";
import { createChimneySystem } from "@topics/powerplant_design/steam_power_plants/chimney/system.js";
import { createChimneyRecursiveSpatialView } from "@topics/powerplant_design/steam_power_plants/chimney/spatial_composition.js";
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

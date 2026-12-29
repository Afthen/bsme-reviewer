/**
 * Canonical leaf for surface-type closed feedwater-heater heat transfer.
 */
import { CLOSED_FEEDWATER_VARS_DB } from "@topics/powerplant_design/steam_power_plants/feedwater_heaters/closed_feedwater_heater/schema.js";
import { CLOSED_FEEDWATER_RELATIONS } from "@topics/powerplant_design/steam_power_plants/feedwater_heaters/closed_feedwater_heater/relations.js";
import { createClosedFeedwaterSystem } from "@topics/powerplant_design/steam_power_plants/feedwater_heaters/closed_feedwater_heater/system.js";
import { createClosedFeedwaterRecursiveSpatialView } from "@topics/powerplant_design/steam_power_plants/feedwater_heaters/closed_feedwater_heater/spatial_composition.js";
export const closedFeedwaterTopic = Object.freeze({
    id: "powerplant_design_closed_feedwater_heater",
    title: "Closed Feedwater Heater",
    subject: "Powerplant Design",
    category: "Steam Power Plants",
    categoryPath: Object.freeze(["Steam Power Plants", "Feedwater Heaters"]),
    noun: "surface-type regenerative feedwater heater",
    varsDb: CLOSED_FEEDWATER_VARS_DB,
    equations: CLOSED_FEEDWATER_RELATIONS,
    createSystem: createClosedFeedwaterSystem,
    createSpatialView: createClosedFeedwaterRecursiveSpatialView
});

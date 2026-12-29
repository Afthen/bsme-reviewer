/**
 * Canonical leaf for direct-contact open feedwater-heater mixing.
 */
import { OPEN_FEEDWATER_VARS_DB } from "@topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/schema.js";
import { OPEN_FEEDWATER_RELATIONS } from "@topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/relations.js";
import { createOpenFeedwaterSystem } from "@topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/system.js";
import { createOpenFeedwaterRecursiveSpatialView } from "@topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/spatial_composition.js";
import type { ProjectedTopicSystem } from "@core/knowledge/topic_system_projection.js";
export const openFeedwaterTopic = Object.freeze({
  id:"powerplant_design_open_feedwater_heater",
  title:"Open Feedwater Heater",
  subject:"Powerplant Design",
  category:"Steam Power Plants",
  categoryPath:Object.freeze(["Steam Power Plants","Feedwater Heaters"]),
  noun:"direct-contact regenerative feedwater heater",
  varsDb:OPEN_FEEDWATER_VARS_DB,
  equations:OPEN_FEEDWATER_RELATIONS,
  createSystem:createOpenFeedwaterSystem,
  createSpatialView: (system: ProjectedTopicSystem) => ({
    ...createOpenFeedwaterRecursiveSpatialView(system),
    title: "Open feedwater heater process flow",
    description: "Feedwater and extraction steam enter a direct-contact mixing volume and leave as one mixed stream, validated against the source mass and energy balance.",
    caption: "Schematic topology only; node positions and equipment sizes are not physical dimensions."
  })
});

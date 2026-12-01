/**
 * Canonical leaf for direct-contact open feedwater-heater mixing.
 */
import { OPEN_FEEDWATER_VARS_DB } from "./schema.js";
import { OPEN_FEEDWATER_RELATIONS } from "./relations.js";
import { createOpenFeedwaterSystem } from "./system.js";
import { createOpenFeedwaterSpatialModel } from "./diagram.js";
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
  createSpatialModel:createOpenFeedwaterSpatialModel
});

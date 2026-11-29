/**
 * Canonical leaf for photovoltaic array electrical output and energy yield.
 */
import { SOLAR_PV_VARS_DB } from "./schema.js";
import { SOLAR_PV_RELATIONS } from "./relations.js";
import { createSolarPvSystem } from "./system.js";
export const solarPvTopic = Object.freeze({
  id:"powerplant_design_solar_photovoltaic",
  title:"Solar Photovoltaic Powerplant",
  subject:"Powerplant Design",
  category:"Renewable Power Plants",
  categoryPath:Object.freeze(["Renewable Power Plants"]),
  noun:"grid-connected solar photovoltaic array",
  varsDb:SOLAR_PV_VARS_DB,
  equations:SOLAR_PV_RELATIONS,
  createSystem:createSolarPvSystem
});

/**
 * Canonical leaf for wind kinetic power, rotor capture, and electrical output.
 */
import { WIND_POWER_VARS_DB } from "./schema.js";
import { WIND_POWER_RELATIONS } from "./relations.js";
import { createWindPowerSystem } from "./system.js";
export const windPowerTopic = Object.freeze({
  id:"powerplant_design_wind_powerplant",
  title:"Wind Powerplant",
  subject:"Powerplant Design",
  category:"Renewable Power Plants",
  categoryPath:Object.freeze(["Renewable Power Plants"]),
  noun:"horizontal-axis wind turbine and electrical generator",
  varsDb:WIND_POWER_VARS_DB,
  equations:WIND_POWER_RELATIONS,
  createSystem:createWindPowerSystem
});

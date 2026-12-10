/**
 * src/topics/hvac/cooling_tower/schema.js
 * Self-contained Cooling Tower Schema with exhaustive board-exam aliases.
 */

import { DIMENSIONS } from "../../../core/dimensions.js";
import { CONSTANTS_DB } from "../../../core/constants_registry.js";

export const TOWER_VARS_DB = Object.freeze({
  "m_w":     { name: "Water Mass Flow", symbol: "\\dot{m}_w", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s", aliases: ["Water Mass Flow", "Circulating Water Rate", "Cooling Water Rate", "Condenser Water Flow Rate", "Warm Water Rate"] },
  "m_a":     { name: "Air Mass Flow", symbol: "\\dot{m}_a", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s", aliases: ["Air Mass Flow", "Draft Air Rate", "Cooling Tower Air Flow", "Air Mass Flow Rate", "Dry Air Rate"] },
  "m_evap":  { name: "Evaporation Loss Rate", symbol: "\\dot{m}_{evap}", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s", aliases: ["Evaporation Loss Rate", "Evaporated Water Rate", "Water Evaporation Rate"] },
  "m_bd":    { name: "Blowdown Rate", symbol: "\\dot{m}_{bd}", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s", aliases: ["Blowdown Rate", "Bleed-off Water Rate", "Blowdown Loss Rate"] },
  "m_drift": { name: "Drift Loss Rate", symbol: "\\dot{m}_{drift}", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s", aliases: ["Drift Loss Rate", "Windage Loss Rate", "Carryover Water Loss"] },
  "m_mu":    { name: "Make-up Water Rate", symbol: "\\dot{m}_{mu}", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s", aliases: ["Make-up Water Rate", "Total Make-up Water", "Make-up Requirement", "Total Water Loss Rate"] },
  "f_drift": { name: "Synthetic Drift Loss Fraction (0.2% Exercise Assumption)", symbol: "f_{drift}", dimension: DIMENSIONS.PERCENTAGE, unit: "%", aliases: ["Synthetic Drift Loss Fraction", "Drift Loss Fraction", "Drift Loss Percentage", "Windage Percentage"] },
  "COC":     { name: "Cycles of Concentration", symbol: "\\text{COC}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", aliases: ["Cycles of Concentration", "Concentration Ratio", "Blowdown Concentration Factor"] },
  "LG":      { name: "Liquid-to-Gas Ratio", symbol: "L/G", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", aliases: ["Liquid-to-Gas Ratio", "Water-to-Air Mass Ratio", "L/G Ratio"] },
  "eta_ct":  { name: "Cooling Tower Efficiency", symbol: "\\eta_{ct}", dimension: DIMENSIONS.PERCENTAGE, unit: "%", aliases: ["Cooling Tower Efficiency", "Tower Thermal Effectiveness", "Cooling Effectiveness"] },
  "t_w1":    { name: "Entering Water Temp", symbol: "t_{w1}", dimension: DIMENSIONS.TEMPERATURE, unit: "°C", aliases: ["Entering Water Temp", "Hot Water Temp", "Warm Water Temp", "Condenser Water Leaving Temp"] },
  "t_w2":    { name: "Leaving Water Temp", symbol: "t_{w2}", dimension: DIMENSIONS.TEMPERATURE, unit: "°C", aliases: ["Leaving Water Temp", "Cold Water Temp", "Cooled Water Temp", "Basin Water Temp"] },
  "t_wb1":   { name: "Entering Air Wet-Bulb", symbol: "t_{wb1}", dimension: DIMENSIONS.TEMPERATURE, unit: "°C", aliases: ["Entering Air Wet-Bulb", "Ambient Wet-Bulb Temp", "Outside Wet-Bulb", "Entering Wet Bulb"] },
  "h_1":     { name: "Entering Air Enthalpy", symbol: "h_1", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg", aliases: ["Entering Air Enthalpy", "Enthalpy of Draft Air"] },
  "h_2":     { name: "Leaving Air Enthalpy", symbol: "h_2", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg", aliases: ["Leaving Air Enthalpy", "Exhaust Air Enthalpy"] },
  "W_1":     { name: "Entering Humidity Ratio", symbol: "W_1", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", aliases: ["Entering Humidity Ratio", "Entering Moisture Content"] },
  "W_2":     { name: "Leaving Humidity Ratio", symbol: "W_2", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", aliases: ["Leaving Humidity Ratio", "Exhaust Moisture Content"] },
  "v_1":     { name: "Entering Air Specific Volume", symbol: "v_1", dimension: DIMENSIONS.SPECIFIC_VOLUME, unit: "m^3/kg", aliases: ["Entering Air Specific Volume", "Inlet Air Specific Volume"] },
  "V_a":     { name: "Entering Air Volume Flow", symbol: "V_a", dimension: DIMENSIONS.VOLUME_FLOW, unit: "m^3/s", aliases: ["Entering Air Volume Flow", "Air Volume Flow Rate", "Tower Fan Capacity"] },
  "V_w":     { name: "Circulating Water Volume Flow", symbol: "V_w", dimension: DIMENSIONS.VOLUME_FLOW, unit: "L/s", aliases: ["Circulating Water Volume Flow", "Condenser Water Volume Rate", "Pump Water Flow Rate"] },
  "rho_w":   { name: "Liquid Water Density (Fixed 25°C Reference)", symbol: "\\rho_w", dimension: DIMENSIONS.DENSITY, unit: "kg/m^3", aliases: ["Liquid Water Density at 25°C", "Water Density", "Density of Circulating Water"] },
  "c_pw":    { ...CONSTANTS_DB.c_pw, name: "Liquid Water Specific Heat (Fixed 25°C Reference)", aliases: ["Liquid Water Specific Heat at 25°C", "Specific Heat of Water"] },
  "R_ct":    { name: "Cooling Range", symbol: "Range", dimension: DIMENSIONS.TEMPERATURE, unit: "Δ°C", aliases: ["Cooling Range", "Range", "Water Temperature Drop", "Actual Cooling"] },
  "A_ct":    { name: "Cooling Approach", symbol: "Approach", dimension: DIMENSIONS.TEMPERATURE, unit: "Δ°C", aliases: ["Cooling Approach", "Approach", "Tower Approach"] },
  "Q_rej":   { name: "Heat Rejected", symbol: "Q_{rej}", dimension: DIMENSIONS.POWER, unit: "kW", aliases: ["Heat Rejected", "Cooling Tower Heat Load", "Heat Removed from Water", "Heat Absorbed by Air", "Q_{rej}", "q_{rej}"] }
});

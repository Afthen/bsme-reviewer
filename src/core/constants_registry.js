/**
 * src/core/constants_registry.js
 * Universal core engineering constants registry with memory mode flags.
 */

import { DIMENSIONS } from "./dimensions.js";

export const CONSTANTS_DB = Object.freeze({
  "c_pw": {
    name: "Specific Heat of Water",
    symbol: "c_{pw}",
    dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY,
    unit: "kJ/kg-ΔK",
    valueSI: 4.187,
    valueUS: 1.0,
    unitSI: "kJ/kg-ΔK",
    unitUS: "Btu/(lb_m*Δ°R)",
    isConstant: true,
    constantClass: "material_property",
    goalEligibility: "sampled-only",
    aliases: ["Specific Heat of Water", "Water Specific Heat", "c_{pw}"]
  },
  "cp_w": {
    name: "Specific Heat of Water",
    symbol: "c_{p,w}",
    dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY,
    unit: "kJ/kg-ΔK",
    valueSI: 4.187,
    valueUS: 1.0,
    unitSI: "kJ/kg-ΔK",
    unitUS: "Btu/(lb_m*Δ°R)",
    isConstant: true,
    constantClass: "material_property",
    goalEligibility: "sampled-only",
    aliases: ["Specific Heat of Water", "Water Specific Heat", "c_{p,w}"]
  },
  "c_pa": {
    name: "Specific Heat of Air",
    symbol: "c_{pa}",
    dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY,
    unit: "kJ/kg-ΔK",
    valueSI: 1.0062,
    valueUS: 0.24,
    unitSI: "kJ/kg-ΔK",
    unitUS: "Btu/(lb_m*Δ°R)",
    isConstant: true,
    constantClass: "material_property",
    goalEligibility: "sampled-only",
    aliases: ["Specific Heat of Air", "Air Specific Heat", "c_{pa}"]
  },
  "c_p": {
    name: "Specific Heat at Constant Pressure",
    symbol: "c_p",
    dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY,
    unit: "kJ/kg-ΔK",
    valueSI: 1.0062,
    valueUS: 0.24,
    unitSI: "kJ/kg-ΔK",
    unitUS: "Btu/(lb_m*Δ°R)",
    isConstant: true,
    constantClass: "material_property",
    goalEligibility: "sampled-only",
    aliases: ["Specific Heat at Constant Pressure", "c_p"]
  },
  "c_v": {
    name: "Specific Heat at Constant Volume",
    symbol: "c_v",
    dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY,
    unit: "kJ/kg-ΔK",
    valueSI: 0.7186,
    valueUS: 0.1714,
    unitSI: "kJ/kg-ΔK",
    unitUS: "Btu/(lb_m*Δ°R)",
    isConstant: true,
    constantClass: "material_property",
    goalEligibility: "sampled-only",
    aliases: ["Specific Heat at Constant Volume", "c_v"]
  },
  "g": {
    name: "Acceleration Due to Gravity",
    symbol: "g",
    dimension: DIMENSIONS.ACCELERATION,
    unit: "m/s^2",
    valueSI: 9.81,
    valueUS: 32.2,
    unitSI: "m/s^2",
    unitUS: "ft/s^2",
    isConstant: true,
    constantClass: "environmental_parameter",
    goalEligibility: "sampled-only",
    aliases: ["Gravity", "Acceleration Due to Gravity", "g"]
  }
});

export function getConstantValue(constKey, sys = "SI") {
  const meta = CONSTANTS_DB[constKey];
  if (!meta) return 0;
  return sys === "US" ? meta.valueUS : meta.valueSI;
}

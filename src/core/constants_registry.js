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
  "T_scale": {
    name: "Carrier Empirical Temperature Scale", symbol: "T_{scale}",
    dimension: DIMENSIONS.TEMPERATURE, unit: "ΔK", valueSI: 1500, valueUS: 2700,
    unitSI: "ΔK", unitUS: "Δ°R", isConstant: true,
    constantClass: "empirical_coefficient", goalEligibility: "never",
    aliases: ["Carrier Empirical Temperature Scale", "T_scale"]
  },
  "c_pv": {
    name: "Specific Heat of Water Vapor", symbol: "c_{pv}",
    dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY, unit: "kJ/kg-ΔK", valueSI: 1.88, valueUS: 0.449,
    unitSI: "kJ/kg-ΔK", unitUS: "Btu/(lb_m*Δ°R)", isConstant: true,
    constantClass: "material_property", goalEligibility: "sampled-only",
    aliases: ["Specific Heat of Water Vapor", "c_pv"]
  },
  "h_fg": {
    name: "Latent Heat of Vaporization at 0°C", symbol: "h_{fg}",
    dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg", valueSI: 2501, valueUS: 1075,
    unitSI: "kJ/kg", unitUS: "Btu/lb_m", isConstant: true,
    constantClass: "material_property", goalEligibility: "sampled-only",
    aliases: ["Latent Heat of Vaporization", "h_fg"]
  },
  "R_da": {
    name: "Specific Gas Constant for Dry Air", symbol: "R_{da}",
    dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY, unit: "kJ/kg-ΔK", valueSI: 0.287, valueUS: 0.0685,
    unitSI: "kJ/kg-ΔK", unitUS: "Btu/(lb_m*Δ°R)", isConstant: true,
    constantClass: "material_property", goalEligibility: "sampled-only",
    aliases: ["Specific Gas Constant for Dry Air", "R_da"]
  },
  "T_ref": {
    name: "Psychrometric Enthalpy Reference Temperature", symbol: "T_{ref}",
    dimension: DIMENSIONS.TEMPERATURE, unit: "°C", valueSI: 0, valueUS: 32,
    unitSI: "°C", unitUS: "°F", isConstant: true,
    constantClass: "reference_property", goalEligibility: "never",
    aliases: ["Psychrometric Enthalpy Reference Temperature", "T_ref"]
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

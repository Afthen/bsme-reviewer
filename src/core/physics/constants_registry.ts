/**
 * src/core/physics/constants_registry.ts
 * Universal core engineering constants registry with memory mode flags.
 */

import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { DimensionLabel } from "@core/physics/dimensions.js";

export type ConstantClass = "material_property" | "reference_property" | "empirical_coefficient" | "environmental_parameter";
export type GoalEligibility = "sampled-only" | "never";

export interface ConstantMetadata {
  readonly name: string;
  readonly symbol: string;
  readonly dimension: DimensionLabel;
  readonly unit: string;
  readonly valueSI: number;
  readonly valueUS: number;
  readonly unitSI: string;
  readonly unitUS: string;
  readonly isConstant: true;
  readonly constantClass: ConstantClass;
  readonly goalEligibility: GoalEligibility;
  readonly aliases: readonly string[];
}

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
  "P_ref": {
    name: "Psychrometric Reference Pressure", symbol: "P_{ref}",
    dimension: DIMENSIONS.PRESSURE, unit: "kPa", valueSI: 100, valueUS: 14.5037738,
    unitSI: "kPa", unitUS: "psi", isConstant: true,
    constantClass: "reference_property", goalEligibility: "never",
    aliases: ["Psychrometric Reference Pressure", "P_ref"]
  },
  "T_const": {
    name: "Liley Empirical Temperature Scale", symbol: "T_{L}",
    dimension: DIMENSIONS.TEMPERATURE, unit: "ΔK", valueSI: 5333.33, valueUS: 9599.994,
    unitSI: "ΔK", unitUS: "Δ°R", isConstant: true,
    constantClass: "empirical_coefficient", goalEligibility: "never",
    aliases: ["Liley Empirical Temperature Scale", "T_const"]
  },
  "T_scale": {
    name: "Ventilated Psychrometer Equivalent Temperature Scale", symbol: "T_{scale}",
    dimension: DIMENSIONS.TEMPERATURE, unit: "ΔK", valueSI: 1510.5740181268882, valueUS: 2719.0332326283987,
    unitSI: "ΔK", unitUS: "Δ°R", isConstant: true,
    constantClass: "empirical_coefficient", goalEligibility: "never",
    aliases: ["Ventilated Psychrometer Equivalent Temperature Scale", "T_scale"]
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
} satisfies Readonly<Record<string, ConstantMetadata>>);
const CONSTANTS_BY_KEY: Readonly<Record<string, ConstantMetadata>> = CONSTANTS_DB;

export function getConstantValue(constKey: string, sys = "SI"): number {
  const meta = CONSTANTS_BY_KEY[constKey];
  if (!meta) return 0;
  return sys === "US" ? meta.valueUS : meta.valueSI;
}

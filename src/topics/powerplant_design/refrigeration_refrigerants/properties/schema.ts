import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  h_f: { name: "Saturated Liquid Enthalpy", symbol: "h_f", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
  h_g: { name: "Saturated Vapor Enthalpy", symbol: "h_g", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
  h_fg: { name: "Latent Heat of Vaporization", symbol: "h_{fg}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg", domain: { min: 0, minInclusive: false } },
  rho_f: { name: "Saturated Liquid Density", symbol: "\\rho_f", dimension: DIMENSIONS.DENSITY, unit: "kg/m^3", domain: { min: 0, minInclusive: false } },
  rho_g: { name: "Saturated Vapor Density", symbol: "\\rho_g", dimension: DIMENSIONS.DENSITY, unit: "kg/m^3", domain: { min: 0, minInclusive: false } },
  rho_ratio: { name: "Liquid-to-Vapor Density Ratio", symbol: "\\rho_{ratio}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

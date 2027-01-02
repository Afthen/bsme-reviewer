import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  m: { name: "Refrigerant Mass Flow Rate", symbol: "\\dot m", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s", domain: { min: 0, minInclusive: false } },
  h1: { name: "Compressor Inlet Enthalpy", symbol: "h_1", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
  h4: { name: "Expansion Valve Outlet Enthalpy", symbol: "h_4", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
  Q_L: { name: "Refrigeration Capacity", symbol: "Q_L", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  Q_ton: { name: "One Refrigeration Ton", symbol: "Q_{ton}", dimension: DIMENSIONS.POWER, unit: "kW", isConstant: true },
  TR: { name: "Capacity in Refrigeration Tons", symbol: "TR", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

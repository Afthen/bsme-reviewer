import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  m_ref: { name: "Refrigerant Mass Flow Rate", symbol: "\\dot m_{ref}", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s", domain: { min: 0, minInclusive: false } },
  h_in: { name: "Evaporator Inlet Enthalpy", symbol: "h_{in}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
  h_out: { name: "Evaporator Outlet Enthalpy", symbol: "h_{out}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
  Q_L: { name: "Evaporator Refrigeration Effect", symbol: "Q_L", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  Q_ton: { name: "One Refrigeration Ton", symbol: "Q_{ton}", dimension: DIMENSIONS.POWER, unit: "kW", isConstant: true },
  TR: { name: "Evaporator Capacity in Refrigeration Tons", symbol: "TR", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  Q_L: { name: "Refrigeration Effect", symbol: "Q_L", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  W_in: { name: "Compressor Work Input", symbol: "W_{in}", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  Q_H: { name: "Condenser Heat Rejection", symbol: "Q_H", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  m_w: { name: "Condenser Cooling-Water Mass Flow", symbol: "\\dot m_w", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s", domain: { min: 0, minInclusive: false } },
  cp_w: { name: "Cooling-Water Specific Heat Capacity", symbol: "c_{p,w}", dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY, unit: "kJ/kg-\u0394K", domain: { min: 0, minInclusive: false } },
  dT_w: { name: "Cooling-Water Temperature Rise", symbol: "\\Delta T_w", dimension: DIMENSIONS.TEMPERATURE, unit: "\u0394K", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

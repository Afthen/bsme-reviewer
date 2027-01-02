import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  m: { name: "Product Mass", symbol: "m", dimension: DIMENSIONS.MASS, unit: "kg", domain: { min: 0, minInclusive: false } },
  cp: { name: "Product Specific Heat Capacity", symbol: "c_p", dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY, unit: "kJ/kg-\u0394K", domain: { min: 0, minInclusive: false } },
  dT: { name: "Product Temperature Drop", symbol: "\\Delta T", dimension: DIMENSIONS.TEMPERATURE, unit: "\u0394K", domain: { min: 0, minInclusive: false } },
  t: { name: "Cooling Time", symbol: "t", dimension: DIMENSIONS.TIME, unit: "s", domain: { min: 0, minInclusive: false } },
  Q: { name: "Cooling Load", symbol: "Q", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  Q_ton: { name: "One Refrigeration Ton", symbol: "Q_{ton}", dimension: DIMENSIONS.POWER, unit: "kW", isConstant: true },
  TR: { name: "Cooling Load in Refrigeration Tons", symbol: "TR", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

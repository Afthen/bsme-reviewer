import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  m: { name: "Ice Mass Produced", symbol: "m", dimension: DIMENSIONS.MASS, unit: "kg", domain: { min: 0, minInclusive: false } },
  h_fg: { name: "Latent Heat of Fusion of Water", symbol: "h_{fg}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg", domain: { min: 0, minInclusive: false } },
  t: { name: "Operating Time", symbol: "t", dimension: DIMENSIONS.TIME, unit: "s", domain: { min: 0, minInclusive: false } },
  Q: { name: "Ice Plant Cooling Capacity", symbol: "Q", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  Q_ton: { name: "One Refrigeration Ton", symbol: "Q_{ton}", dimension: DIMENSIONS.POWER, unit: "kW", isConstant: true },
  TR: { name: "Ice Plant Capacity in Refrigeration Tons", symbol: "TR", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

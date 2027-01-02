import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  C: {
    name: "Carbon Content",
    symbol: "C",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "%",
    typical: [0.1, 0.8],
    domain: { min: 0 },
  },
  limit: {
    name: "High-Carbon Limit",
    symbol: "C_{hc}",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "%",
    typical: [0.6, 0.6],
  },
  k: {
    name: "Limit Scale",
    symbol: "k",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless",
    typical: [1, 1],
    domain: { min: 0 },
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

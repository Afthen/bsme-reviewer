import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  r1: {
    name: "Volume-to-Area Ratio A",
    symbol: "(V/A)_1",
    dimension: DIMENSIONS.LENGTH,
    unit: "cm",
    typical: [0.2, 0.4],
    domain: { min: 0 },
  },
  r2: {
    name: "Volume-to-Area Ratio B",
    symbol: "(V/A)_2",
    dimension: DIMENSIONS.LENGTH,
    unit: "cm",
    typical: [0.2, 0.4],
    domain: { min: 0 },
  },
  ratio: {
    name: "Solidification Time Ratio",
    symbol: "t_2/t_1",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless",
    typical: [1, 1.3],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

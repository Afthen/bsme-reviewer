import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  t0: {
    name: "Initial Thickness",
    symbol: "t_0",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [20, 30],
    domain: { min: 0 },
  },
  tf: {
    name: "Final Thickness",
    symbol: "t_f",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [15, 20],
    domain: { min: 0 },
  },
  r: {
    name: "Percent Reduction",
    symbol: "r",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "%",
    typical: [20, 35],
  },
  eps: {
    name: "True Strain",
    symbol: "epsilon",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless",
    typical: [0.3, 0.35],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

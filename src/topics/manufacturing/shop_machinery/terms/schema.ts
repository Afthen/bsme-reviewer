import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  n: {
    name: "Machine Tool Term Count",
    symbol: "n",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless",
  },
  k: {
    name: "Term Scale",
    symbol: "k",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless",
    typical: [1, 1],
    domain: { min: 0 },
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

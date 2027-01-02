import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  n: {
    name: "Gauge Term Count",
    symbol: "n",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "1",
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

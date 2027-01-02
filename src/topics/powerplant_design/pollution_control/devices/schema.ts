import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  x: { name: "X", symbol: "x", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  y: { name: "Y", symbol: "y", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

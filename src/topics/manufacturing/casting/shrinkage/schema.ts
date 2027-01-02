import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  L_part: {
    name: "Part Length",
    symbol: "L_part",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [100, 300],
    domain: { min: 0 },
  },
  s: {
    name: "Shrink Allowance",
    symbol: "s",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless",
    typical: [0.01, 0.02],
  },
  L_p: {
    name: "Pattern Length",
    symbol: "L_p",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [100, 310],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

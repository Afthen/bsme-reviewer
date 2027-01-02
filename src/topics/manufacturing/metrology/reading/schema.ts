import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  sleeve: {
    name: "Sleeve Reading",
    symbol: "s",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [12, 13],
    domain: { min: 0 },
  },
  thimble: {
    name: "Thimble Mark",
    symbol: "t",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless",
    typical: [15, 20],
    domain: { min: 0 },
  },
  pitch: {
    name: "Thimble Least Count",
    symbol: "p",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [0.01, 0.01],
    domain: { min: 0 },
  },
  reading: {
    name: "Micrometer Reading",
    symbol: "R",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [12.6, 12.7],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

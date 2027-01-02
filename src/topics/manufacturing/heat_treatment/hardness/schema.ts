import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  F: {
    name: "Test Load",
    symbol: "F",
    dimension: DIMENSIONS.FORCE,
    unit: "kgf",
    typical: [2900, 3100],
    domain: { min: 0 },
  },
  D: {
    name: "Ball Diameter",
    symbol: "D",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [9.5, 10.5],
    domain: { min: 0 },
  },
  d: {
    name: "Dent Diameter",
    symbol: "d",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [3.4, 3.6],
    domain: { min: 0 },
  },
  HB: {
    name: "Brinell Hardness",
    symbol: "HB",
    dimension: DIMENSIONS.PRESSURE,
    unit: "kgf/mm^2",
    typical: [295, 310],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

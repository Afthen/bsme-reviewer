import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  D: {
    name: "Work Diameter",
    symbol: "D",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [45, 55],
    domain: { min: 0 },
  },
  n: {
    name: "Spindle Speed",
    symbol: "n",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "rev/min",
    typical: [550, 650],
    domain: { min: 0 },
  },
  v: {
    name: "Cutting Speed",
    symbol: "v",
    dimension: DIMENSIONS.VELOCITY,
    unit: "m/min",
    typical: [90, 100],
  },
  F_blank: {
    name: "Blanking Force",
    symbol: "F_b",
    dimension: DIMENSIONS.FORCE,
    unit: "kN",
    typical: [90, 95],
  },
  tonnage: {
    name: "Press Tonnage",
    symbol: "T",
    dimension: DIMENSIONS.FORCE,
    unit: "kN",
    typical: [95, 105],
  },
  margin: {
    name: "Press Margin",
    symbol: "M",
    dimension: DIMENSIONS.FORCE,
    unit: "kN",
    typical: [5, 6],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

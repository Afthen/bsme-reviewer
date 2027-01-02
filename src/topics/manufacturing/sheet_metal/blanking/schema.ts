import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  tau: {
    name: "Shear Strength",
    symbol: "tau",
    dimension: DIMENSIONS.PRESSURE,
    unit: "MPa",
    typical: [280, 320],
    domain: { min: 0 },
  },
  L: {
    name: "Cut Length",
    symbol: "L",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [150, 160],
    domain: { min: 0 },
  },
  t: {
    name: "Sheet Thickness",
    symbol: "t",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [1.8, 2.2],
    domain: { min: 0 },
  },
  F: {
    name: "Blanking Force",
    symbol: "F",
    dimension: DIMENSIONS.FORCE,
    unit: "N",
    typical: [90000, 95000],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  sigma_f: {
    name: "Flow Stress",
    symbol: "sigma_f",
    dimension: DIMENSIONS.PRESSURE,
    unit: "MPa",
    typical: [150, 200],
    domain: { min: 0 },
  },
  A: {
    name: "Projected Contact Area",
    symbol: "A",
    dimension: DIMENSIONS.AREA,
    unit: "mm^2",
    typical: [3000, 5000],
    domain: { min: 0 },
  },
  F: {
    name: "Forging Force",
    symbol: "F",
    dimension: DIMENSIONS.FORCE,
    unit: "N",
    typical: [600000, 800000],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  A0: {
    name: "Billet Area",
    symbol: "A_0",
    dimension: DIMENSIONS.AREA,
    unit: "mm^2",
    typical: [400, 600],
    domain: { min: 0 },
  },
  Af: {
    name: "Product Area",
    symbol: "A_f",
    dimension: DIMENSIONS.AREA,
    unit: "mm^2",
    typical: [70, 90],
    domain: { min: 0 },
  },
  R: {
    name: "Extrusion Ratio",
    symbol: "R",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless",
    typical: [6, 7],
  },
  k: {
    name: "Extrusion Constant",
    symbol: "k",
    dimension: DIMENSIONS.PRESSURE,
    unit: "MPa",
    typical: [250, 350],
  },
  F: {
    name: "Ideal Extrusion Force",
    symbol: "F",
    dimension: DIMENSIONS.FORCE,
    unit: "N",
    typical: [270000, 280000],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

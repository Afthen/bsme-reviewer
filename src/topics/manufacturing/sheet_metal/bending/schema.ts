import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  theta: {
    name: "Bend Angle",
    symbol: "theta",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "deg",
    typical: [90, 90],
    domain: { min: 0 },
  },
  R: {
    name: "Inside Bend Radius",
    symbol: "R",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [3, 5],
    domain: { min: 0 },
  },
  t: {
    name: "Sheet Thickness",
    symbol: "t",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [1.5, 2.5],
    domain: { min: 0 },
  },
  K: {
    name: "K Factor",
    symbol: "K",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless",
    typical: [0.3, 0.35],
  },
  BA: {
    name: "Bend Allowance",
    symbol: "BA",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [7, 8],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

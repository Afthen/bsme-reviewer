import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  hole_min: {
    name: "Hole Minimum",
    symbol: "D_min",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [60, 60.01],
    domain: { min: 0 },
  },
  hole_max: {
    name: "Hole Maximum",
    symbol: "D_max",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [60.02, 60.04],
    domain: { min: 0 },
  },
  shaft_min: {
    name: "Shaft Minimum",
    symbol: "d_min",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [59.93, 59.95],
    domain: { min: 0 },
  },
  shaft_max: {
    name: "Shaft Maximum",
    symbol: "d_max",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [59.97, 59.99],
    domain: { min: 0 },
  },
  hole_tol: {
    name: "Hole Tolerance",
    symbol: "T_h",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [0.02, 0.04],
  },
  shaft_tol: {
    name: "Shaft Tolerance",
    symbol: "T_s",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [0.03, 0.05],
  },
  allowance: {
    name: "Allowance",
    symbol: "A",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [0.01, 0.03],
  },
  largest_clearance: {
    name: "Largest Clearance",
    symbol: "C_max",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [0.08, 0.1],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

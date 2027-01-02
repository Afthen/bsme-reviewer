import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  A: { name: "Cross-sectional Area", symbol: "A", dimension: DIMENSIONS.AREA, unit: "m^2", typical: [0.03, 0.06], domain: { min: 0.001, max: 10 } },
  v: { name: "Belt Speed", symbol: "v", dimension: DIMENSIONS.VELOCITY, unit: "m/s", typical: [1, 2.5], domain: { min: 0.01, max: 10 } },
  rho: { name: "Bulk Density", symbol: "rho", dimension: DIMENSIONS.DENSITY, unit: "t/m^3", typical: [0.5, 1.5], domain: { min: 0.01, max: 10 } },
  Q: { name: "Capacity", symbol: "Q", dimension: DIMENSIONS.MASS_FLOW, unit: "t/h" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
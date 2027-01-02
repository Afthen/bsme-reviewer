import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  W: { name: "Load", symbol: "W", dimension: DIMENSIONS.FORCE, unit: "N", typical: [1000, 20000], domain: { min: 1, max: 1e7 } },
  L: { name: "Bearing Length", symbol: "L", dimension: DIMENSIONS.LENGTH, unit: "m", typical: [0.05, 0.1], domain: { min: 0.001, max: 10 } },
  d: { name: "Bearing Diameter", symbol: "d", dimension: DIMENSIONS.LENGTH, unit: "m", typical: [0.03, 0.08], domain: { min: 0.001, max: 10 } },
  p: { name: "Bearing Pressure", symbol: "p", dimension: DIMENSIONS.PRESSURE, unit: "Pa" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
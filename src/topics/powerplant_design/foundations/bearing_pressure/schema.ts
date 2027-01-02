import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  W: { name: "Load", symbol: "W", dimension: DIMENSIONS.FORCE, unit: "N", typical: [100000, 200000], domain: { min: 1, max: 1e8 } },
  A: { name: "Area", symbol: "A", dimension: DIMENSIONS.AREA, unit: "m^2", typical: [1, 5], domain: { min: 0.001, max: 1000 } },
  p: { name: "Bearing Pressure", symbol: "p", dimension: DIMENSIONS.PRESSURE, unit: "Pa" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
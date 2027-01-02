import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  k: { name: "Thermal Conductivity", symbol: "k", dimension: DIMENSIONS.HEAT_TRANSFER_COEFF, unit: "W/(m K)", typical: [10, 50], domain: { min: 0.01, max: 1000 } },
  A: { name: "Area", symbol: "A", dimension: DIMENSIONS.AREA, unit: "m^2", typical: [0.1, 5], domain: { min: 0.001, max: 1000 } },
  dT: { name: "Temperature Difference", symbol: "dT", dimension: DIMENSIONS.TEMPERATURE, unit: "K", typical: [10, 100], domain: { min: 0.1, max: 10000 } },
  L: { name: "Thickness", symbol: "L", dimension: DIMENSIONS.LENGTH, unit: "m", typical: [0.001, 0.1], domain: { min: 0.0001, max: 10 } },
  Q: { name: "Heat Rate", symbol: "Q", dimension: DIMENSIONS.POWER, unit: "W" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
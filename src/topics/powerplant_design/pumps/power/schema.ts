import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  rho: { name: "Fluid Density", symbol: "rho", dimension: DIMENSIONS.DENSITY, unit: "kg/m^3", typical: [900, 1100], domain: { min: 1, max: 2000 } },
  g: { name: "Gravitational Acceleration", symbol: "g", dimension: DIMENSIONS.ACCELERATION, unit: "m/s^2" },
  Q: { name: "Volume Flow Rate", symbol: "Q", dimension: DIMENSIONS.VOLUME_FLOW, unit: "m^3/s", typical: [0.01, 1], domain: { min: 0.001, max: 10 } },
  H: { name: "Total Head", symbol: "H", dimension: DIMENSIONS.LENGTH, unit: "m", typical: [5, 100], domain: { min: 0.1, max: 500 } },
  eta: { name: "Pump Efficiency", symbol: "eta", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", typical: [0.5, 0.9], domain: { min: 0.01, max: 1 } },
  P_w: { name: "Water Power", symbol: "P_w", dimension: DIMENSIONS.POWER, unit: "W" },
  P_b: { name: "Brake Power", symbol: "P_b", dimension: DIMENSIONS.POWER, unit: "W" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
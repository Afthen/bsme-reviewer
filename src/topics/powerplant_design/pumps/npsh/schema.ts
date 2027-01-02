import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  p_atm: { name: "Atmospheric Pressure", symbol: "p_atm", dimension: DIMENSIONS.PRESSURE, unit: "Pa", typical: [101325, 101325], domain: { min: 0, max: 1e7 } },
  p_v: { name: "Vapour Pressure", symbol: "p_v", dimension: DIMENSIONS.PRESSURE, unit: "Pa", typical: [1000, 5000], domain: { min: 0, max: 1e7 } },
  rho: { name: "Fluid Density", symbol: "rho", dimension: DIMENSIONS.DENSITY, unit: "kg/m^3", typical: [900, 1100], domain: { min: 1, max: 2000 } },
  g: { name: "Gravitational Acceleration", symbol: "g", dimension: DIMENSIONS.ACCELERATION, unit: "m/s^2" },
  z: { name: "Static Head", symbol: "z", dimension: DIMENSIONS.LENGTH, unit: "m", typical: [1, 10], domain: { min: -100, max: 100 } },
  h_f: { name: "Friction Head", symbol: "h_f", dimension: DIMENSIONS.LENGTH, unit: "m", typical: [0.1, 5], domain: { min: 0, max: 100 } },
  NPSH_A: { name: "Available NPSH", symbol: "NPSH_A", dimension: DIMENSIONS.LENGTH, unit: "m" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
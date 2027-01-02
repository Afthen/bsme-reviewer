import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  nu: { name: "Kinematic Viscosity", symbol: "nu", dimension: DIMENSIONS.KINEMATIC_VISCOSITY, unit: "m^2/s", typical: [1e-5, 1e-4], domain: { min: 1e-8, max: 1 } },
  rho: { name: "Density", symbol: "rho", dimension: DIMENSIONS.DENSITY, unit: "kg/m^3", typical: [800, 900], domain: { min: 1, max: 3000 } },
  mu: { name: "Dynamic Viscosity", symbol: "mu", dimension: DIMENSIONS.DYNAMIC_VISCOSITY, unit: "Pa s" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
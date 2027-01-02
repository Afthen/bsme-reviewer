import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  ppm: { name: "Concentration (ppm)", symbol: "ppm", dimension: DIMENSIONS.DIMENSIONLESS, unit: "ppm", typical: [1, 200], domain: { min: 0, max: 1e6 } },
  MW: { name: "Molecular Weight", symbol: "MW", dimension: DIMENSIONS.MOLAR_MASS, unit: "g/mol", typical: [1, 100], domain: { min: 0.01, max: 1000 } },
  C: { name: "Concentration", symbol: "C", dimension: DIMENSIONS.DENSITY, unit: "mg/m^3" },
  Q: { name: "Gas Flow", symbol: "Q", dimension: DIMENSIONS.VOLUME_FLOW, unit: "m^3/h", typical: [100, 10000], domain: { min: 0.01, max: 1e7 } },
  E: { name: "Emission Rate", symbol: "E", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/h" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
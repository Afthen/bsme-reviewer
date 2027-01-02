import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  A: {
    name: "Weld Cross-Section Area",
    symbol: "A",
    dimension: DIMENSIONS.AREA,
    unit: "mm^2",
    typical: [10, 40],
    domain: { min: 0 },
  },
  L: {
    name: "Weld Length",
    symbol: "L",
    dimension: DIMENSIONS.LENGTH,
    unit: "mm",
    typical: [100, 500],
    domain: { min: 0 },
  },
  rho: {
    name: "Steel Density",
    symbol: "rho",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "g/cm^3",
    typical: [7.8, 7.9],
  },
  m: {
    name: "Weld Metal Mass",
    symbol: "m",
    dimension: DIMENSIONS.MASS,
    unit: "g",
    typical: [50, 200],
  },
  eta: {
    name: "Deposition Efficiency",
    symbol: "eta",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless",
    typical: [0.6, 0.7],
    domain: { min: 0.01, max: 1 },
  },
  m_e: {
    name: "Electrode Mass",
    symbol: "m_e",
    dimension: DIMENSIONS.MASS,
    unit: "g",
    typical: [80, 150],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

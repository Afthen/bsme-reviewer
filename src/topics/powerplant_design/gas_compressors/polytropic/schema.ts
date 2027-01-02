import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  n: { name: "Polytropic Exponent", symbol: "n", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", typical: [1.2, 1.4], domain: { min: 1.1, max: 1.5 } },
  R: { name: "Gas Constant", symbol: "R", dimension: DIMENSIONS.SPECIFIC_GAS_CONSTANT, unit: "kJ/(kg K)", typical: [0.2, 0.3], domain: { min: 0.01, max: 10 }, isConstant: true },
  T1: { name: "Inlet Temperature", symbol: "T1", dimension: DIMENSIONS.TEMPERATURE, unit: "K", typical: [280, 320], domain: { min: 1, max: 2000 } },
  p1: { name: "Inlet Pressure", symbol: "p1", dimension: DIMENSIONS.PRESSURE, unit: "kPa", typical: [90, 110], domain: { min: 1, max: 10000 } },
  p2: { name: "Outlet Pressure", symbol: "p2", dimension: DIMENSIONS.PRESSURE, unit: "kPa", typical: [400, 900], domain: { min: 1, max: 10000 } },
  w: { name: "Polytropic Work per kg", symbol: "w", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
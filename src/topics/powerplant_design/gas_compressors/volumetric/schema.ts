import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  c: { name: "Clearance Fraction", symbol: "c", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", typical: [0.03, 0.1], domain: { min: 0.03, max: 0.1 } },
  p1: { name: "Inlet Pressure", symbol: "p1", dimension: DIMENSIONS.PRESSURE, unit: "kPa", typical: [90, 110], domain: { min: 1, max: 10000 } },
  p2: { name: "Outlet Pressure", symbol: "p2", dimension: DIMENSIONS.PRESSURE, unit: "kPa", typical: [300, 500], domain: { min: 1, max: 10000 } },
  n: { name: "Polytropic Exponent", symbol: "n", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", typical: [1.2, 1.4], domain: { min: 1.2, max: 1.4 } },
  eta_v: { name: "Volumetric Efficiency", symbol: "eta_v", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, max: 1 } }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
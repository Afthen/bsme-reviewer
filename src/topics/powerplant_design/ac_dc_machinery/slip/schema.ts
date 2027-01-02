import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  f: { name: "Frequency", symbol: "f", dimension: DIMENSIONS.FREQUENCY, unit: "Hz", typical: [50, 60], domain: { min: 1, max: 1000 } },
  P: { name: "Poles", symbol: "P", dimension: DIMENSIONS.COUNT, unit: "dimless", typical: [2, 8], domain: { min: 2, max: 100 } },
  ns: { name: "Synchronous Speed", symbol: "ns", dimension: DIMENSIONS.ROT_SPEED, unit: "rpm" },
  n: { name: "Rotor Speed", symbol: "n", dimension: DIMENSIONS.ROT_SPEED, unit: "rpm", typical: [1700, 3500], domain: { min: 1, max: 100000 } },
  s: { name: "Slip", symbol: "s", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
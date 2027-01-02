import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  P_out: { name: "Output Power", symbol: "P_out", dimension: DIMENSIONS.POWER, unit: "kW", typical: [5, 20], domain: { min: 0.01, max: 1e6 } },
  P_in: { name: "Input Power", symbol: "P_in", dimension: DIMENSIONS.POWER, unit: "kW", typical: [5, 25], domain: { min: 0.01, max: 1e6 } },
  eta: { name: "Efficiency", symbol: "eta", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
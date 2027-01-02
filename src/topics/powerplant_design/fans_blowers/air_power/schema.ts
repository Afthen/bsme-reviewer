import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  Q: { name: "Volume Flow Rate", symbol: "Q", dimension: DIMENSIONS.VOLUME_FLOW, unit: "m^3/s", typical: [0.5, 5], domain: { min: 0.01, max: 100 } },
  dp: { name: "Pressure Rise", symbol: "dp", dimension: DIMENSIONS.PRESSURE, unit: "Pa", typical: [100, 1000], domain: { min: 1, max: 100000 } },
  eta: { name: "Fan Efficiency", symbol: "eta", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", typical: [0.5, 0.85], domain: { min: 0.01, max: 1 } },
  P: { name: "Air Power", symbol: "P", dimension: DIMENSIONS.POWER, unit: "W" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
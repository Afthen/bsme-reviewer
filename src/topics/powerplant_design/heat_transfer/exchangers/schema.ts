import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  dT1: { name: "Terminal Difference 1", symbol: "dT1", dimension: DIMENSIONS.TEMPERATURE, unit: "K", typical: [30, 60], domain: { min: 0.1, max: 10000 } },
  dT2: { name: "Terminal Difference 2", symbol: "dT2", dimension: DIMENSIONS.TEMPERATURE, unit: "K", typical: [20, 50], domain: { min: 0.1, max: 10000 } },
  LMTD: { name: "Log Mean Temperature Difference", symbol: "LMTD", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
  U: { name: "Overall Heat Transfer Coefficient", symbol: "U", dimension: DIMENSIONS.HEAT_TRANSFER_COEFF, unit: "W/(m^2 K)", typical: [100, 1000], domain: { min: 0.1, max: 100000 } },
  A: { name: "Area", symbol: "A", dimension: DIMENSIONS.AREA, unit: "m^2", typical: [1, 10], domain: { min: 0.001, max: 1000 } },
  Q: { name: "Heat Rate", symbol: "Q", dimension: DIMENSIONS.POWER, unit: "W" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  N1: { name: "Speed 1", symbol: "N1", dimension: DIMENSIONS.ROT_SPEED, unit: "rpm", typical: [1000, 3600], domain: { min: 1, max: 10000 } },
  N2: { name: "Speed 2", symbol: "N2", dimension: DIMENSIONS.ROT_SPEED, unit: "rpm", typical: [1000, 3600], domain: { min: 1, max: 10000 } },
  Q1: { name: "Flow Rate 1", symbol: "Q1", dimension: DIMENSIONS.VOLUME_FLOW, unit: "m^3/s" },
  Q2: { name: "Flow Rate 2", symbol: "Q2", dimension: DIMENSIONS.VOLUME_FLOW, unit: "m^3/s" },
  H1: { name: "Head 1", symbol: "H1", dimension: DIMENSIONS.LENGTH, unit: "m" },
  H2: { name: "Head 2", symbol: "H2", dimension: DIMENSIONS.LENGTH, unit: "m" },
  P1: { name: "Power 1", symbol: "P1", dimension: DIMENSIONS.POWER, unit: "W" },
  P2: { name: "Power 2", symbol: "P2", dimension: DIMENSIONS.POWER, unit: "W" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
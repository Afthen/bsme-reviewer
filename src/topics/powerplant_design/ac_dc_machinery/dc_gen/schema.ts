import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const VARS = Object.freeze({
  V: { name: "Terminal Voltage", symbol: "V", dimension: DIMENSIONS.ELECTRIC_POTENTIAL, unit: "V", typical: [200, 240], domain: { min: 0, max: 10000 } },
  Ia: { name: "Armature Current", symbol: "Ia", dimension: DIMENSIONS.ELECTRIC_CURRENT, unit: "A", typical: [10, 100], domain: { min: 0, max: 10000 } },
  Ra: { name: "Armature Resistance", symbol: "Ra", dimension: DIMENSIONS.ELECTRIC_RESISTANCE, unit: "ohm", typical: [0.1, 1], domain: { min: 0.001, max: 100 } },
  E: { name: "Generated EMF", symbol: "E", dimension: DIMENSIONS.ELECTRIC_POTENTIAL, unit: "V" }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);
import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  V: {
    name: "Arc Voltage",
    symbol: "V",
    dimension: DIMENSIONS.PRESSURE,
    unit: "V",
    typical: [20, 30],
    domain: { min: 0 },
  },
  I: {
    name: "Welding Current",
    symbol: "I",
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "A",
    typical: [100, 250],
    domain: { min: 0 },
  },
  v: {
    name: "Travel Speed",
    symbol: "v",
    dimension: DIMENSIONS.VELOCITY,
    unit: "mm/s",
    typical: [3, 8],
    domain: { min: 0.1 },
  },
  H: {
    name: "Heat Input",
    symbol: "H",
    dimension: DIMENSIONS.ENERGY,
    unit: "J/mm",
    typical: [500, 1200],
  },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

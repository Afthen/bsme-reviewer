import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  T_low: { name: "Lower Saturation Temperature", symbol: "T_{low}", dimension: DIMENSIONS.TEMPERATURE, unit: "K", domain: { min: 0, minInclusive: false } },
  T_high: { name: "Higher Saturation Temperature", symbol: "T_{high}", dimension: DIMENSIONS.TEMPERATURE, unit: "K", domain: { min: 0, minInclusive: false } },
  dT: { name: "Saturation Temperature Difference", symbol: "\\Delta T", dimension: DIMENSIONS.TEMPERATURE, unit: "\u0394K", domain: { min: 0, minInclusive: false } },
  P_low: { name: "Saturation Pressure at Lower Temperature", symbol: "P_{low}", dimension: DIMENSIONS.PRESSURE, unit: "kPa", domain: { min: 0, minInclusive: false } },
  P_high: { name: "Saturation Pressure at Higher Temperature", symbol: "P_{high}", dimension: DIMENSIONS.PRESSURE, unit: "kPa", domain: { min: 0, minInclusive: false } },
  P_ratio: { name: "Saturation Pressure Ratio", symbol: "P_{ratio}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

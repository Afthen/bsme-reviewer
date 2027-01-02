import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  T_L: { name: "Cold-Space Absolute Temperature", symbol: "T_L", dimension: DIMENSIONS.TEMPERATURE, unit: "K", domain: { min: 0, minInclusive: false } },
  T_H: { name: "Hot-Surroundings Absolute Temperature", symbol: "T_H", dimension: DIMENSIONS.TEMPERATURE, unit: "K", domain: { min: 0, minInclusive: false } },
  COP_max: { name: "Maximum Refrigeration COP", symbol: "COP_{max}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
  Q_L: { name: "Required Refrigeration Effect", symbol: "Q_L", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  W_min: { name: "Minimum Compressor Work Input", symbol: "W_{min}", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  Q_L: { name: "Refrigeration Effect", symbol: "Q_L", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  W_in: { name: "Compressor Work Input", symbol: "W_{in}", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  Q_H: { name: "Heat Rejected at Condenser", symbol: "Q_H", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  COP_R: { name: "Refrigeration Coefficient of Performance", symbol: "COP_R", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
  COP_HP: { name: "Heat Pump Coefficient of Performance", symbol: "COP_{HP}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

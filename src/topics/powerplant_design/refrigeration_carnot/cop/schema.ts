import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  T_L: { name: "Cold-Space Absolute Temperature", symbol: "T_L", dimension: DIMENSIONS.TEMPERATURE, unit: "K", domain: { min: 0, minInclusive: false } },
  T_H: { name: "Hot-Surroundings Absolute Temperature", symbol: "T_H", dimension: DIMENSIONS.TEMPERATURE, unit: "K", domain: { min: 0, minInclusive: false } },
  COP_R: { name: "Carnot Refrigeration COP", symbol: "COP_R", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
  COP_HP: { name: "Carnot Heat Pump COP", symbol: "COP_{HP}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

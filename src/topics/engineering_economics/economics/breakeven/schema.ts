import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const ECONOMICSBREAKEVEN_VARS_DB = Object.freeze({
  "Q": { name: "Break-Even Quantity", symbol: "Q", dimension: DIMENSIONS.DIMENSIONLESS, unit: "units", nameAliases: ["Break-Even Quantity"], symbolAliases: ["Q"], aliases: ["Break-Even Quantity"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

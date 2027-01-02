import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const ECONOMICSDEPRECIATION_VARS_DB = Object.freeze({
  "d": { name: "Annual Depreciation", symbol: "d", dimension: DIMENSIONS.CURRENCY, unit: "currency", nameAliases: ["Annual Depreciation"], symbolAliases: ["d"], aliases: ["Annual Depreciation"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

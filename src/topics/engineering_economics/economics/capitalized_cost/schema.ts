import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const ECONOMICSCAPITALIZEDCOST_VARS_DB = Object.freeze({
  "CC": { name: "Capitalized Cost", symbol: "CC", dimension: DIMENSIONS.CURRENCY, unit: "currency", nameAliases: ["Capitalized Cost"], symbolAliases: ["CC"], aliases: ["Capitalized Cost"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

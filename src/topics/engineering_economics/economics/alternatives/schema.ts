import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const ECONOMICSALTERNATIVES_VARS_DB = Object.freeze({
  "P_A": { name: "Present Worth A", symbol: "P_A", dimension: DIMENSIONS.CURRENCY, unit: "currency", nameAliases: ["Present Worth A"], symbolAliases: ["P_A"], aliases: ["Present Worth A"] },
  "P_B": { name: "Present Worth B", symbol: "P_B", dimension: DIMENSIONS.CURRENCY, unit: "currency", nameAliases: ["Present Worth B"], symbolAliases: ["P_B"], aliases: ["Present Worth B"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

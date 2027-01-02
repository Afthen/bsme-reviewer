import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const WORM_GEARS_RATIO_VARS_DB = Object.freeze({
  "Ng": { name: "Gear Teeth", symbol: "N_g", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Gear Teeth"], symbolAliases: ["N_g"], aliases: ["Gear Teeth"] },
  "Nw": { name: "Worm Threads", symbol: "N_w", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Worm Threads"], symbolAliases: ["N_w"], aliases: ["Worm Threads"] },
  "m": { name: "Gear Ratio", symbol: "m", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Gear Ratio"], symbolAliases: ["m"], aliases: ["Gear Ratio"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

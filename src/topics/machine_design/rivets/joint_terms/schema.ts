import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const RIVETS_JOINT_TERMS_VARS_DB = Object.freeze({
  "Pj": { name: "Joint Strength", symbol: "P_j", dimension: DIMENSIONS.FORCE, unit: "kN", nameAliases: ["Joint Strength"], symbolAliases: ["P_j"], aliases: ["Joint Strength"] },
  "Ps": { name: "Solid Plate Strength", symbol: "P_s", dimension: DIMENSIONS.FORCE, unit: "kN", nameAliases: ["Solid Plate Strength"], symbolAliases: ["P_s"], aliases: ["Solid Plate Strength"] },
  "eta": { name: "Joint Efficiency", symbol: "eta", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Joint Efficiency"], symbolAliases: ["eta"], aliases: ["Joint Efficiency"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

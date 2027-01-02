import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const RIVETS_SHEAR_VARS_DB = Object.freeze({
  "F": { name: "Applied Load", symbol: "F", dimension: DIMENSIONS.FORCE, unit: "N", nameAliases: ["Applied Load"], symbolAliases: ["F"], aliases: ["Applied Load"] },
  "n": { name: "Number of Rivets", symbol: "n", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Number of Rivets"], symbolAliases: ["n"], aliases: ["Number of Rivets"] },
  "d": { name: "Rivet Diameter", symbol: "d", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Rivet Diameter"], symbolAliases: ["d"], aliases: ["Rivet Diameter"] },
  "tau": { name: "Shear Stress", symbol: "tau", dimension: DIMENSIONS.STRESS, unit: "MPa", nameAliases: ["Shear Stress"], symbolAliases: ["tau"], aliases: ["Shear Stress"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

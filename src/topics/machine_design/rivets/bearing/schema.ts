import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const RIVETS_BEARING_VARS_DB = Object.freeze({
  "F": { name: "Applied Load", symbol: "F", dimension: DIMENSIONS.FORCE, unit: "N", nameAliases: ["Applied Load"], symbolAliases: ["F"], aliases: ["Applied Load"] },
  "n": { name: "Number of Rivets", symbol: "n", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Number of Rivets"], symbolAliases: ["n"], aliases: ["Number of Rivets"] },
  "d": { name: "Rivet Diameter", symbol: "d", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Rivet Diameter"], symbolAliases: ["d"], aliases: ["Rivet Diameter"] },
  "t": { name: "Plate Thickness", symbol: "t", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Plate Thickness"], symbolAliases: ["t"], aliases: ["Plate Thickness"] },
  "sigmab": { name: "Bearing Stress", symbol: "sigma_b", dimension: DIMENSIONS.STRESS, unit: "MPa", nameAliases: ["Bearing Stress"], symbolAliases: ["sigma_b"], aliases: ["Bearing Stress"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

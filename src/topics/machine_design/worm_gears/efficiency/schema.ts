import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const WORM_GEARS_EFFICIENCY_VARS_DB = Object.freeze({
  "lambda": { name: "Lead Angle", symbol: "lambda", dimension: DIMENSIONS.ANGLE, unit: "deg", nameAliases: ["Lead Angle"], symbolAliases: ["lambda"], aliases: ["Lead Angle"] },
  "mu": { name: "Friction Coefficient", symbol: "mu", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Friction Coefficient"], symbolAliases: ["mu"], aliases: ["Friction Coefficient"] },
  "eta": { name: "Efficiency", symbol: "eta", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Efficiency"], symbolAliases: ["eta"], aliases: ["Efficiency"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

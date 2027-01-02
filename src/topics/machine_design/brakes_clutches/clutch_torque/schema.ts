import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const BRAKES_CLUTCHES_CLUTCH_TORQUE_VARS_DB = Object.freeze({
  "mu": { name: "Friction Coefficient", symbol: "mu", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Friction Coefficient"], symbolAliases: ["mu"], aliases: ["Friction Coefficient"] },
  "F": { name: "Actuating Force", symbol: "F", dimension: DIMENSIONS.FORCE, unit: "N", nameAliases: ["Actuating Force"], symbolAliases: ["F"], aliases: ["Actuating Force"] },
  "ro": { name: "Outer Radius", symbol: "r_o", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Outer Radius"], symbolAliases: ["r_o"], aliases: ["Outer Radius"] },
  "ri": { name: "Inner Radius", symbol: "r_i", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Inner Radius"], symbolAliases: ["r_i"], aliases: ["Inner Radius"] },
  "T": { name: "Torque", symbol: "T", dimension: DIMENSIONS.TORQUE, unit: "N-m", nameAliases: ["Torque"], symbolAliases: ["T"], aliases: ["Torque"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

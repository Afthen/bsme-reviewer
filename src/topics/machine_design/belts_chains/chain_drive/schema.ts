import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const BELTS_CHAINS_CHAIN_DRIVE_VARS_DB = Object.freeze({
  "p": { name: "Chain Pitch", symbol: "p", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Chain Pitch"], symbolAliases: ["p"], aliases: ["Chain Pitch"] },
  "z": { name: "Sprocket Teeth", symbol: "z", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Sprocket Teeth"], symbolAliases: ["z"], aliases: ["Sprocket Teeth"] },
  "n": { name: "Rotational Speed", symbol: "n", dimension: DIMENSIONS.ROT_SPEED, unit: "rpm", nameAliases: ["Rotational Speed"], symbolAliases: ["n"], aliases: ["Rotational Speed"] },
  "v": { name: "Chain Speed", symbol: "v", dimension: DIMENSIONS.VELOCITY, unit: "m/s", nameAliases: ["Chain Speed"], symbolAliases: ["v"], aliases: ["Chain Speed"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

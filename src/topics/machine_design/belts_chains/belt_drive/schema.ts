import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const BELTS_CHAINS_BELT_DRIVE_VARS_DB = Object.freeze({
  "D": { name: "Pulley Diameter", symbol: "D", dimension: DIMENSIONS.LENGTH, unit: "m", nameAliases: ["Pulley Diameter"], symbolAliases: ["D"], aliases: ["Pulley Diameter"] },
  "n": { name: "Rotational Speed", symbol: "n", dimension: DIMENSIONS.ROT_SPEED, unit: "rpm", nameAliases: ["Rotational Speed"], symbolAliases: ["n"], aliases: ["Rotational Speed"] },
  "v": { name: "Belt Speed", symbol: "v", dimension: DIMENSIONS.VELOCITY, unit: "m/s", nameAliases: ["Belt Speed"], symbolAliases: ["v"], aliases: ["Belt Speed"] },
  "P": { name: "Power", symbol: "P", dimension: DIMENSIONS.POWER, unit: "kW", nameAliases: ["Power"], symbolAliases: ["P"], aliases: ["Power"] },
  "dT": { name: "Tension Difference", symbol: "T_1-T_2", dimension: DIMENSIONS.FORCE, unit: "N", nameAliases: ["Tension Difference"], symbolAliases: ["T_1-T_2"], aliases: ["Tension Difference"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const BRAKES_CLUTCHES_HEAT_VARS_DB = Object.freeze({
  "I": { name: "Moment of Inertia", symbol: "I", dimension: DIMENSIONS.MASS_MOMENT_OF_INERTIA, unit: "kg-m2", nameAliases: ["Moment of Inertia"], symbolAliases: ["I"], aliases: ["Moment of Inertia"] },
  "n": { name: "Rotational Speed", symbol: "n", dimension: DIMENSIONS.ROT_SPEED, unit: "rpm", nameAliases: ["Rotational Speed"], symbolAliases: ["n"], aliases: ["Rotational Speed"] },
  "t": { name: "Stopping Time", symbol: "t", dimension: DIMENSIONS.TIME, unit: "s", nameAliases: ["Stopping Time"], symbolAliases: ["t"], aliases: ["Stopping Time"] },
  "E": { name: "Stop Energy", symbol: "E", dimension: DIMENSIONS.ENERGY, unit: "kJ", nameAliases: ["Stop Energy"], symbolAliases: ["E"], aliases: ["Stop Energy"] },
  "rate": { name: "Heat Rate", symbol: "rate", dimension: DIMENSIONS.POWER, unit: "kW", nameAliases: ["Heat Rate"], symbolAliases: ["rate"], aliases: ["Heat Rate"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

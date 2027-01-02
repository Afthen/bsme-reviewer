import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const BEARINGS_JOURNAL_PRESSURE_VARS_DB = Object.freeze({
  "W": { name: "Bearing Load", symbol: "W", dimension: DIMENSIONS.FORCE, unit: "N", nameAliases: ["Bearing Load"], symbolAliases: ["W"], aliases: ["Bearing Load"] },
  "L": { name: "Bearing Length", symbol: "L", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Bearing Length"], symbolAliases: ["L"], aliases: ["Bearing Length"] },
  "d": { name: "Journal Diameter", symbol: "d", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Journal Diameter"], symbolAliases: ["d"], aliases: ["Journal Diameter"] },
  "pb": { name: "Bearing Pressure", symbol: "p_b", dimension: DIMENSIONS.STRESS, unit: "MPa", nameAliases: ["Bearing Pressure"], symbolAliases: ["p_b"], aliases: ["Bearing Pressure"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const BELTS_CHAINS_BELT_LENGTH_VARS_DB = Object.freeze({
  "D1": { name: "Small Pulley Diameter", symbol: "D_1", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Small Pulley Diameter"], symbolAliases: ["D_1"], aliases: ["Small Pulley Diameter"] },
  "D2": { name: "Large Pulley Diameter", symbol: "D_2", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Large Pulley Diameter"], symbolAliases: ["D_2"], aliases: ["Large Pulley Diameter"] },
  "C": { name: "Center Distance", symbol: "C", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Center Distance"], symbolAliases: ["C"], aliases: ["Center Distance"] },
  "L": { name: "Belt Length", symbol: "L", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Belt Length"], symbolAliases: ["L"], aliases: ["Belt Length"] },
  "theta": { name: "Angle of Contact", symbol: "theta", dimension: DIMENSIONS.ANGLE, unit: "deg", nameAliases: ["Angle of Contact"], symbolAliases: ["theta"], aliases: ["Angle of Contact"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

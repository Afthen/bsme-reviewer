import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const WORM_GEARS_LEAD_ANGLE_VARS_DB = Object.freeze({
  "z1": { name: "Worm Starts", symbol: "z_1", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Worm Starts"], symbolAliases: ["z_1"], aliases: ["Worm Starts"] },
  "m": { name: "Module", symbol: "m", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Module"], symbolAliases: ["m"], aliases: ["Module"] },
  "dw": { name: "Worm Pitch Diameter", symbol: "d_w", dimension: DIMENSIONS.LENGTH, unit: "mm", nameAliases: ["Worm Pitch Diameter"], symbolAliases: ["d_w"], aliases: ["Worm Pitch Diameter"] },
  "lambda": { name: "Lead Angle", symbol: "lambda", dimension: DIMENSIONS.ANGLE, unit: "deg", nameAliases: ["Lead Angle"], symbolAliases: ["lambda"], aliases: ["Lead Angle"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

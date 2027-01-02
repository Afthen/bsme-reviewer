import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const BEARINGS_BACKWARD_SIZING_VARS_DB = Object.freeze({
  "P": { name: "Equivalent Dynamic Load", symbol: "P", dimension: DIMENSIONS.FORCE, unit: "kN", nameAliases: ["Equivalent Dynamic Load"], symbolAliases: ["P"], aliases: ["Equivalent Dynamic Load"] },
  "n": { name: "Rotational Speed", symbol: "n", dimension: DIMENSIONS.ROT_SPEED, unit: "rpm", nameAliases: ["Rotational Speed"], symbolAliases: ["n"], aliases: ["Rotational Speed"] },
  "L10h": { name: "Target Life in Hours", symbol: "L_{10h}", dimension: DIMENSIONS.TIME, unit: "h", nameAliases: ["Target Life in Hours"], symbolAliases: ["L_{10h}"], aliases: ["Target Life in Hours"] },
  "L10": { name: "Required Rating Life", symbol: "L_{10}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "million rev", nameAliases: ["Required Rating Life"], symbolAliases: ["L_{10}"], aliases: ["Required Rating Life"] },
  "Creq": { name: "Required Dynamic Load Rating", symbol: "C_{req}", dimension: DIMENSIONS.FORCE, unit: "kN", nameAliases: ["Required Dynamic Load Rating"], symbolAliases: ["C_{req}"], aliases: ["Required Dynamic Load Rating"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

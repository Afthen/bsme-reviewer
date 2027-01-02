import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
export const BEARINGS_RATING_LIFE_VARS_DB = Object.freeze({
  "C": { name: "Dynamic Load Rating", symbol: "C", dimension: DIMENSIONS.FORCE, unit: "kN", nameAliases: ["Dynamic Load Rating"], symbolAliases: ["C"], aliases: ["Dynamic Load Rating"] },
  "P": { name: "Equivalent Dynamic Load", symbol: "P", dimension: DIMENSIONS.FORCE, unit: "kN", nameAliases: ["Equivalent Dynamic Load"], symbolAliases: ["P"], aliases: ["Equivalent Dynamic Load"] },
  "p": { name: "Life Exponent", symbol: "p", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", nameAliases: ["Life Exponent"], symbolAliases: ["p"], aliases: ["Life Exponent"] },
  "n": { name: "Rotational Speed", symbol: "n", dimension: DIMENSIONS.ROT_SPEED, unit: "rpm", nameAliases: ["Rotational Speed"], symbolAliases: ["n"], aliases: ["Rotational Speed"] },
  "L10": { name: "Basic Rating Life", symbol: "L_{10}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "million rev", nameAliases: ["Basic Rating Life"], symbolAliases: ["L_{10}"], aliases: ["Basic Rating Life"] },
  "L10h": { name: "Rating Life in Hours", symbol: "L_{10h}", dimension: DIMENSIONS.TIME, unit: "h", nameAliases: ["Rating Life in Hours"], symbolAliases: ["L_{10h}"], aliases: ["Rating Life in Hours"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const ECONOMICSDEFERREDANNUITY_VARS_DB = Object.freeze({
  "A": { name: "Annuity Payment", symbol: "A", dimension: DIMENSIONS.CURRENCY, unit: "currency",
    nameAliases: ["Annuity Payment", "Periodic Payment"], symbolAliases: ["A"], aliases: ["Annuity Payment", "Periodic Payment"] },
  "i": { name: "Interest Rate per Period", symbol: "i", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
    nameAliases: ["Interest Rate per Period", "Interest Rate"], symbolAliases: ["i"], aliases: ["Interest Rate per Period", "Interest Rate"] },
  "n": { name: "Number of Payments", symbol: "n", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
    nameAliases: ["Number of Payments", "Number of Periods"], symbolAliases: ["n"], aliases: ["Number of Payments", "Number of Periods"] },
  "d": { name: "Deferral Periods", symbol: "d", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
    nameAliases: ["Deferral Periods", "Deferred Periods"], symbolAliases: ["d"], aliases: ["Deferral Periods", "Deferred Periods"] },
  "P": { name: "Present Worth", symbol: "P", dimension: DIMENSIONS.CURRENCY, unit: "currency",
    nameAliases: ["Present Worth", "Present Value"], symbolAliases: ["P"], aliases: ["Present Worth", "Present Value"] }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

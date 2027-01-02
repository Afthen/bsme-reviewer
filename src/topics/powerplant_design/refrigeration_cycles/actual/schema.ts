import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  COP_ideal: { name: "Ideal Refrigeration COP", symbol: "COP_{ideal}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
  eta_c: { name: "Compressor Isentropic Efficiency", symbol: "\\eta_c", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0.05, max: 1 } },
  COP_actual: { name: "Actual Refrigeration COP", symbol: "COP_{actual}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
  W_ideal: { name: "Ideal Compressor Work Input", symbol: "W_{ideal}", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
  W_actual: { name: "Actual Compressor Work Input", symbol: "W_{actual}", dimension: DIMENSIONS.POWER, unit: "kW", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

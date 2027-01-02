import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  m_ref: { name: "Refrigerant Charge Mass", symbol: "m_{ref}", dimension: DIMENSIONS.MASS, unit: "kg", domain: { min: 0, minInclusive: false } },
  GWP: { name: "Global Warming Potential (100-year)", symbol: "GWP", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: true } },
  m_CO2e: { name: "Carbon-Dioxide-Equivalent Mass", symbol: "m_{CO2e}", dimension: DIMENSIONS.MASS, unit: "kg", domain: { min: 0, minInclusive: true } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

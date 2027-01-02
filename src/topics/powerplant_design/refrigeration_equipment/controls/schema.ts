import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  T_out: { name: "Evaporator Outlet Temperature", symbol: "T_{out}", dimension: DIMENSIONS.TEMPERATURE, unit: "K", domain: { min: 0, minInclusive: false } },
  T_sat: { name: "Evaporator Saturation Temperature", symbol: "T_{sat}", dimension: DIMENSIONS.TEMPERATURE, unit: "K", domain: { min: 0, minInclusive: false } },
  SH: { name: "Evaporator Outlet Superheat", symbol: "SH", dimension: DIMENSIONS.TEMPERATURE, unit: "\u0394K", domain: { min: 0, minInclusive: false } },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

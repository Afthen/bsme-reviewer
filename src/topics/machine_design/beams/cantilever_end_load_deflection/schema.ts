import type { TopicVariableDefinition } from "@contracts/engineering.js";
import { DIMENSIONS } from "@core/physics/dimensions.js";
/**
 * src/topics/machine_design/beams/cantilever_end_load_deflection/schema.js
 * Scoped schema for a cantilever beam with a transverse end point load.
 * Canonical SI units; no empirical claim that sampled values represent real beam performance.
 */
export const CANTILEVER_VARS_DB = Object.freeze({
  P: {
    name: "Transverse end load",
    symbol: "P",
    dimension: DIMENSIONS.FORCE,
    unit: "N"
  },
  L: {
    name: "Cantilever length",
    symbol: "L",
    dimension: DIMENSIONS.LENGTH,
    unit: "m"
  },
  E: {
    name: "Young's modulus",
    symbol: "E",
    dimension: DIMENSIONS.MODULUS,
    unit: "Pa"
  },
  I: {
    name: "Second moment of area",
    symbol: "I",
    dimension: DIMENSIONS.SECOND_MOMENT_OF_AREA,
    unit: "m^4"
  },
  delta: {
    name: "Tip deflection magnitude",
    symbol: "delta",
    dimension: DIMENSIONS.LENGTH,
    unit: "m"
  }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

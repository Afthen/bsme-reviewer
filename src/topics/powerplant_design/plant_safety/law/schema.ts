import { DIMENSIONS } from "@core/physics/dimensions.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export const VARS = Object.freeze({
  h_tr: {
    name: "Top Rail Height",
    symbol: "h_{tr}",
    dimension: DIMENSIONS.LENGTH,
    unit: "m",
    domain: { min: 0, minInclusive: false }
  },
  h_exc: {
    name: "Excavation Depth",
    symbol: "h_{exc}",
    dimension: DIMENSIONS.LENGTH,
    unit: "m",
    domain: { min: 0, minInclusive: false }
  },
  d_tools: {
    name: "Tools and Materials Setback",
    symbol: "d_{tools}",
    dimension: DIMENSIONS.LENGTH,
    unit: "m",
    domain: { min: 0, minInclusive: true }
  },
  d_mach: {
    name: "Machinery Setback",
    symbol: "d_{mach}",
    dimension: DIMENSIONS.LENGTH,
    unit: "m",
    domain: { min: 0, minInclusive: true }
  },
  h_berm: {
    name: "Spoil Berm Height",
    symbol: "h_{berm}",
    dimension: DIMENSIONS.LENGTH,
    unit: "m",
    domain: { min: 0, minInclusive: true }
  },
  h_barr: {
    name: "Excavation Barricade Height",
    symbol: "h_{barr}",
    dimension: DIMENSIONS.LENGTH,
    unit: "m",
    domain: { min: 0, minInclusive: false }
  },
  h_shore: {
    name: "Shoring Trigger Depth",
    symbol: "h_{shore}",
    dimension: DIMENSIONS.LENGTH,
    unit: "m",
    domain: { min: 0, minInclusive: false }
  },
  t_seminar: {
    name: "Safety Seminar Duration",
    symbol: "t_{seminar}",
    dimension: DIMENSIONS.TIME,
    unit: "h",
    domain: { min: 0, minInclusive: true }
  },
  t_so1: {
    name: "SO1 Orientation Duration",
    symbol: "t_{SO1}",
    dimension: DIMENSIONS.TIME,
    unit: "h",
    domain: { min: 0, minInclusive: true }
  },
  t_so2: {
    name: "SO2 Course Duration",
    symbol: "t_{SO2}",
    dimension: DIMENSIONS.TIME,
    unit: "h",
    domain: { min: 0, minInclusive: true }
  }
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

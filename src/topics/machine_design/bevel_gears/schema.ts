/**
 * Straight bevel gear schema: right-angle intersecting shafts and standard
 * straight teeth. Dimensions are measured at the outer and mean pitch cones.
 */
import { DIMENSIONS } from "../../../core/physics/dimensions.js";
import type { TopicVariableDefinition } from "../../../../types/engineering.js";

export const BEVEL_GEAR_VARS_DB = Object.freeze({
  T_1: { name: "Pinion Teeth", symbol: "T_1", dimension: DIMENSIONS.COUNT, unit: "teeth", isInteger: true, domain: { min: 0, minInclusive: false, integer: true } },
  T_2: { name: "Gear Teeth", symbol: "T_2", dimension: DIMENSIONS.COUNT, unit: "teeth", isInteger: true, domain: { min: 0, minInclusive: false, integer: true } },
  m: { name: "Module", symbol: "m", dimension: DIMENSIONS.LENGTH, unit: "mm", domain: { min: 0, minInclusive: false } },
  P_d: { name: "Diametral Pitch", symbol: "P_d", dimension: DIMENSIONS.PITCH, unit: "teeth/in", domain: { min: 0, minInclusive: false } },
  D_P1: { name: "Pinion Outer Pitch Diameter", symbol: "D_1", dimension: DIMENSIONS.LENGTH, domain: { min: 0, minInclusive: false } },
  D_P2: { name: "Gear Outer Pitch Diameter", symbol: "D_2", dimension: DIMENSIONS.LENGTH, domain: { min: 0, minInclusive: false } },
  Sigma: { name: "Shaft Angle", symbol: "\\Sigma", dimension: DIMENSIONS.ANGLE, unit: "deg" },
  delta1: { name: "Pinion Pitch Cone Angle", symbol: "\\delta_1", dimension: DIMENSIONS.ANGLE, unit: "deg" },
  delta2: { name: "Gear Pitch Cone Angle", symbol: "\\delta_2", dimension: DIMENSIONS.ANGLE, unit: "deg" },
  R: { name: "Outer Cone Distance", symbol: "R", dimension: DIMENSIONS.LENGTH, domain: { min: 0, minInclusive: false } },
  b: { name: "Face Width", symbol: "b", dimension: DIMENSIONS.LENGTH, domain: { min: 0, minInclusive: false } },
  D_m1: { name: "Pinion Mean Pitch Diameter", symbol: "D_{m1}", dimension: DIMENSIONS.LENGTH, domain: { min: 0, minInclusive: false } },
  D_m2: { name: "Gear Mean Pitch Diameter", symbol: "D_{m2}", dimension: DIMENSIONS.LENGTH, domain: { min: 0, minInclusive: false } },
  VR: { name: "Speed Ratio", symbol: "VR", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", domain: { min: 0, minInclusive: false } },
  n_1: { name: "Pinion Speed", symbol: "n_1", dimension: DIMENSIONS.ROT_SPEED, unit: "rpm", domain: { min: 0, minInclusive: false } },
  n_2: { name: "Gear Speed", symbol: "n_2", dimension: DIMENSIONS.ROT_SPEED, unit: "rpm", domain: { min: 0, minInclusive: false } },
  phi: { name: "Pressure Angle", symbol: "\\phi", dimension: DIMENSIONS.ANGLE, unit: "deg" },
  M_t: { name: "Pinion Torque", symbol: "M_t", dimension: DIMENSIONS.TORQUE },
  W_t: { name: "Tangential Tooth Load", symbol: "W_t", dimension: DIMENSIONS.FORCE },
  W_r: { name: "Radial Tooth Load", symbol: "W_r", dimension: DIMENSIONS.FORCE },
  W_a: { name: "Axial Thrust Load", symbol: "W_a", dimension: DIMENSIONS.FORCE },
} satisfies Readonly<Record<string, TopicVariableDefinition>>);

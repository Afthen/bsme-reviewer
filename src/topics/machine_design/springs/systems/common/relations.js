/**
 * Shared canonical equations for spring systems.
 *
 * The common equations are identity-stable across every consuming topic and
 * every variadic system instance. Indexed element equations are interned by
 * their physical identity, not re-created as equivalent objects per caller.
 */
import { defineRelation } from "../../../../../core/relation_builder.js";

export const SPRING_SYSTEM_RATE_EQUATION = defineRelation({
  id: "eq_base_spring_system_rate",
  name: "System Hooke's Law",
  canonicalTex: "k_T = \\frac{F_T}{\\delta_T}",
  formula: "k_T = F_T / delta_T"
});

const springElementRateEquations = new Map();

function getSpringElementRateEquation(index) {
  if (!Number.isInteger(index) || index < 1) {
    throw new RangeError("Spring element equation index must be a positive integer.");
  }
  if (!springElementRateEquations.has(index)) {
    springElementRateEquations.set(index, defineRelation({
      id: `eq_base_spring_element_rate__${index}`,
      masteryId: "eq_base_spring_element_rate",
      name: "Individual Spring Element Rate",
      canonicalTex: "F_i = k_i \\delta_i",
      formula: `F_${index} = k_${index} * delta_${index}`
    }));
  }
  return springElementRateEquations.get(index);
}

export function createSpringSystemBaseRelations(count = 3) {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError("Spring system element count must be a positive integer.");
  }
  return Object.freeze([
    SPRING_SYSTEM_RATE_EQUATION,
    ...Array.from({ length: count }, (_, offset) =>
      getSpringElementRateEquation(offset + 1)
    )
  ]);
}

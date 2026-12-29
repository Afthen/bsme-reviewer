/**
 * Shared canonical equations for Series and Parallel spring systems.
 * Indexed element equations are interned by physical identity and reused.
 */
import { defineRelation } from "../../../../../core/knowledge/relation_builder.js";
import type { CompiledRelation } from "../../../../../core/knowledge/relation_builder.js";

const baseEquation = defineRelation({
  id: "eq_base_spring_system_rate",
  name: "System Hooke's Law",
  canonicalTex: "k_T = \\frac{F_T}{\\delta_T}",
  formula: "k_T = F_T / delta_T"
});
if (Array.isArray(baseEquation)) {
  throw new TypeError("System spring rate must compile to exactly one relation.");
}
export const SPRING_SYSTEM_RATE_EQUATION: CompiledRelation = baseEquation;

const springElementRateEquations = new Map<number, CompiledRelation>();

function getSpringElementRateEquation(index: number): CompiledRelation {
  if (!Number.isInteger(index) || index < 1) {
    throw new RangeError("Spring element equation index must be a positive integer.");
  }
  if (!springElementRateEquations.has(index)) {
    const compiled = defineRelation({
      id: `eq_base_spring_element_rate__${index}`,
      masteryId: "eq_base_spring_element_rate",
      name: "Individual Spring Element Rate",
      canonicalTex: "F_i = k_i \\delta_i",
      formula: `F_${index} = k_${index} * delta_${index}`
    });
    if (Array.isArray(compiled)) {
      throw new TypeError("Individual spring rate must compile to exactly one relation.");
    }
    springElementRateEquations.set(index, compiled);
  }
  const relation = springElementRateEquations.get(index);
  if (!relation) throw new RangeError("Spring element equation was not created.");
  return relation;
}

export function createSpringSystemBaseRelations(count: number = 3): readonly CompiledRelation[] {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError("Spring system element count must be a positive integer.");
  }
  return Object.freeze([
    SPRING_SYSTEM_RATE_EQUATION,
    ...Array.from({ length: count }, (_, offset) => getSpringElementRateEquation(offset + 1))
  ]);
}

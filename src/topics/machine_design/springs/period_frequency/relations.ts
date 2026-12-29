/**
 * src/topics/machine_design/springs/period_frequency/relations.js
 * Period and Frequency relations (Lecture Video section 11).
 */

import { defineRelation, compileRelations } from "../../../../core/knowledge/relation_builder.js";

import type { RelationSpec } from "../../../../core/knowledge/relation_builder.js";
export const PERIOD_FREQUENCY_RELATIONS: readonly RelationSpec[] = compileRelations([
  defineRelation({
    id: "eq_spring_period_frequency",
    name: "Period from Frequency",
    canonicalTex: "T = \\frac{1}{f}",
    formula: "T_period = 1 / f",
    requiredUnits: { f: "Hz", T_period: "s" }
  }),
  defineRelation({
    id: "eq_spring_period_mass",
    name: "Mass-Spring Oscillation Period",
    canonicalTex: "T = n_c \\sqrt{\\frac{m}{k}}",
    formula: "T_period = n_cycle * sqrt(m / k)",
    requiredUnits: { n_cycle: "rad", m: "kg", k: "N/m", T_period: "s" }
  }),
  defineRelation({
    id: "eq_pendulum_period_length",
    name: "Simple Pendulum Period",
    canonicalTex: "T = n_c \\sqrt{\\frac{L}{g}}",
    formula: "T_period = n_cycle * sqrt(L_p / g)",
    requiredUnits: { n_cycle: "rad", L_p: "m", g: "m/s^2", T_period: "s" }
  })
]);

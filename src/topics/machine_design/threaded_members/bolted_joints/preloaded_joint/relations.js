/**
 * Preloaded tension-joint equations, valid before separation.
 *
 * Reference: Budynas & Nisbett, Shigley's Mechanical Engineering Design,
 * 10th ed., Chapter 8, §8-4 "Tension Joints"; C = k_b/(k_b+k_m),
 * F_b = F_i + C P, and member compression F_m = F_i - (1-C)P.
 */
import { defineRelation, compileRelations } from "../../../../../core/knowledge/relation_builder.js";
export const PRELOADED_JOINT_RELATIONS = compileRelations([
    defineRelation({
        id: "eq_thread_joint_stiffness_constant",
        name: "Joint Stiffness Constant",
        canonicalTex: "C = \\frac{k_b}{k_b+k_m}",
        formula: "C = k_b / (k_b + k_m)"
    }),
    defineRelation({
        id: "eq_thread_joint_bolt_load",
        name: "Resultant Bolt Load Before Separation",
        canonicalTex: "F_b = F_i + CP",
        formula: "F_b = F_i + C * P"
    }),
    defineRelation({
        id: "eq_thread_joint_member_clamp",
        name: "Remaining Member Clamp Force",
        canonicalTex: "F_m = F_i - (1-C)P",
        formula: "F_m = F_i - (1 - C) * P"
    }),
    defineRelation({
        id: "eq_thread_joint_separation_load",
        name: "External Load at Joint Separation",
        canonicalTex: "P_{sep} = \\frac{F_i}{1-C}",
        formula: "P_sep = F_i / (1 - C)"
    }),
    defineRelation({
        id: "eq_thread_joint_proof_load",
        name: "Bolt Proof Load",
        canonicalTex: "F_p = S_p A_t",
        formula: "F_p = S_p * A_t"
    }),
    defineRelation({
        id: "eq_thread_joint_bolt_stress",
        name: "Bolt Tensile Stress",
        canonicalTex: "\\sigma_b = \\frac{F_b}{A_t}",
        formula: "sigma_b = F_b / A_t"
    }),
    defineRelation({
        id: "eq_thread_joint_proof_factor",
        name: "Factor Against Bolt Proof Load",
        canonicalTex: "n_p = \\frac{F_p}{F_b}",
        formula: "n_p = F_p / F_b"
    }),
    defineRelation({
        id: "eq_thread_joint_separation_factor",
        name: "Factor Against Joint Separation",
        canonicalTex: "n_{sep} = \\frac{P_{sep}}{P}",
        formula: "n_sep = P_sep / P"
    })
]);

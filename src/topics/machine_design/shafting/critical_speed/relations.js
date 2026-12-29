/**
 * src/topics/machine_design/shafting/critical_speed/relations.js
 * Lateral Critical Speed (Rayleigh & Dunkerley Two-Rotor Bounds), Operating Margin,
 * Rotating Unbalance Force, and Jeffcott Undamped Whirl Response.
 * References: Shigley (Ch. 7, Eqs. 7-22 & 7-23), Norton (Ch. 10), Rao (Mechanical Vibrations).
 * The canonical equations show the physical 2*pi and 60 conversion factors.
 * Rayleigh uses combined static deflections delta_1 and delta_2; Dunkerley uses
 * isolated self-deflections delta_11 and delta_22 for the single-rotor speeds.
 * Executable formulas intentionally use identity expressions between variables
 * with distinct declared units; the unit-aware evaluator performs those exact
 * conversions. Do not duplicate conversion factors in the executable AST.
 */
import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
import { EQ_BASE_SHAFT_OMEGA } from "@topics/machine_design/common/shaft_base_relations.js";
export const SHAFT_CRITICAL_SPEED_RELATIONS = compileRelations([
    EQ_BASE_SHAFT_OMEGA,
    defineRelation({
        id: "eq_shaft_cr_w1",
        name: "Rotor 1 Static Weight",
        canonicalTex: "W_1 = m_1 g",
        formula: "W_1 = m_1 * g"
    }),
    defineRelation({
        id: "eq_shaft_cr_k1",
        name: "Lateral Shaft Stiffness at Rotor 1",
        canonicalTex: "k_1 = \\frac{W_1}{\\delta_1}",
        formula: "k_1 = W_1 / delta_1"
    }),
    defineRelation({
        id: "eq_shaft_cr_omega1",
        name: "Rotor 1 Isolated Lateral Critical Angular Frequency",
        canonicalTex: "\\omega_1 = \\sqrt{\\frac{g}{\\delta_{11}}}",
        formula: "omega_1 = sqrt(g / delta_11)"
    }),
    defineRelation({
        id: "eq_shaft_cr_omega2",
        name: "Rotor 2 Isolated Lateral Critical Angular Frequency",
        canonicalTex: "\\omega_2 = \\sqrt{\\frac{g}{\\delta_{22}}}",
        formula: "omega_2 = sqrt(g / delta_22)"
    }),
    defineRelation({
        id: "eq_shaft_cr_dunkerley",
        name: "Dunkerley Lower-Bound Critical Angular Frequency",
        canonicalTex: "\\omega_D = \\frac{1}{\\sqrt{\\frac{1}{\\omega_1^2} + \\frac{1}{\\omega_2^2}}}",
        formula: "omega_D = 1 / sqrt(1 / (omega_1^2) + 1 / (omega_2^2))"
    }),
    defineRelation({
        id: "eq_shaft_cr_f1",
        name: "Rotor 1 Critical Frequency from Angular Frequency",
        canonicalTex: "f_1 = \\frac{\\omega_1}{2\\pi}",
        formula: "f_1 = omega_1"
    }),
    defineRelation({
        id: "eq_shaft_cr_f2",
        name: "Rotor 2 Critical Frequency from Angular Frequency",
        canonicalTex: "f_2 = \\frac{\\omega_2}{2\\pi}",
        formula: "f_2 = omega_2"
    }),
    defineRelation({
        id: "eq_shaft_cr_fR",
        name: "Rayleigh Critical Frequency from Angular Frequency",
        canonicalTex: "f_R = \\frac{\\omega_R}{2\\pi}",
        formula: "f_R = omega_R"
    }),
    defineRelation({
        id: "eq_shaft_cr_rayleigh",
        name: "Rayleigh Energy Critical Angular Frequency",
        canonicalTex: "\\omega_R = \\sqrt{\\frac{g (m_1 \\delta_1 + m_2 \\delta_2)}{m_1 \\delta_1^2 + m_2 \\delta_2^2}}",
        formula: "omega_R = sqrt((g * (m_1 * delta_1 + m_2 * delta_2)) / (m_1 * (delta_1^2) + m_2 * (delta_2^2)))"
    }),
    defineRelation({
        id: "eq_shaft_cr_omega_d",
        name: "Dunkerley Critical Frequency from Angular Speed",
        canonicalTex: "f_D = \\frac{\\omega_D}{2\\pi}",
        formula: "f_D = omega_D"
    }),
    defineRelation({
        id: "eq_shaft_cr_nd",
        name: "Dunkerley Critical Speed (RPM)",
        canonicalTex: "n_D = 60 f_D",
        formula: "n_D = f_D"
    }),
    defineRelation({
        id: "eq_shaft_cr_fop",
        name: "Angular Velocity from Operating Frequency",
        canonicalTex: "\\omega = 2\\pi f_{op}",
        formula: "omega = f_op"
    }),
    defineRelation({
        id: "eq_shaft_cr_rcr",
        name: "Critical Speed Separation Ratio",
        canonicalTex: "r_{cr} = \\frac{n_{op}}{n_D}",
        formula: "r_cr = n_op / n_D"
    }),
    defineRelation({
        id: "eq_shaft_cr_r1",
        name: "Jeffcott Speed Ratio",
        canonicalTex: "r_1 = \\frac{f_{op}}{f_1}",
        formula: "r_1 = f_op / f_1"
    }),
    defineRelation({
        id: "eq_shaft_cr_fu",
        name: "Centrifugal Unbalance Force",
        canonicalTex: "F_u = m_1 e_u \\omega^2",
        formula: "F_u = m_1 * e_unb * (omega^2)"
    }),
    defineRelation({
        id: "eq_shaft_cr_whirl",
        name: "Jeffcott Undamped Whirl Amplitude",
        canonicalTex: "y_w = \\frac{e_u r_1^2}{1 - r_1^2}",
        formula: "y_w = (e_unb * (r_1^2)) / (1 - (r_1^2))"
    }),
    defineRelation({
        id: "eq_shaft_cr_fdyn",
        name: "Synchronous Dynamic Shaft Force",
        canonicalTex: "F_{dyn} = k_1 y_w",
        formula: "F_dyn = k_1 * y_w"
    })
]);

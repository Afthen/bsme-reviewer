/**
 * Square-thread mechanics with thrust-collar friction explicitly excluded.
 *
 * Reference: Budynas & Nisbett, Shigley's Mechanical Engineering Design,
 * 10th ed., §8-2, Eqs. (8-1)–(8-4): raising/lowering torque, self-locking,
 * and raising efficiency. The friction-angle intermediates factor repeated
 * friction terms so each relation remains direction-agnostic.
 */
import { defineRelation, compileRelations } from "../../../../../core/knowledge/relation_builder.js";
export const SQUARE_POWER_SCREW_RELATIONS = compileRelations([
    defineRelation({
        id: "eq_thread_power_mean_diameter",
        name: "Square-Thread Mean Diameter",
        canonicalTex: "d_m = d_o - \\frac{p}{2}",
        formula: "d_m = d_o - p / 2"
    }),
    defineRelation({
        id: "eq_thread_power_lead",
        name: "Lead from Pitch and Thread Starts",
        canonicalTex: "l = n_s p",
        formula: "lead = n_starts * p"
    }),
    defineRelation({
        id: "eq_thread_power_lead_angle",
        name: "Power-Screw Lead Angle",
        canonicalTex: "\\lambda = \\tan^{-1}\\left(\\frac{l}{\\pi d_m}\\right)",
        formula: "lambda = atan(lead / (pi * d_m))"
    }),
    defineRelation({
        id: "eq_thread_power_friction_angle",
        name: "Thread Friction Angle",
        canonicalTex: "\\phi = \\tan^{-1}\\mu",
        formula: "phi_f = atan(mu)"
    }),
    defineRelation({
        id: "eq_thread_power_raising_angle",
        name: "Resultant Angle for Raising",
        canonicalTex: "\\alpha_R = \\lambda + \\phi",
        formula: "alpha_raise = lambda + phi_f"
    }),
    defineRelation({
        id: "eq_thread_power_lowering_angle",
        name: "Resultant Angle for Lowering",
        canonicalTex: "\\alpha_L = \\phi - \\lambda",
        formula: "alpha_lower = phi_f - lambda"
    }),
    defineRelation({
        id: "eq_thread_power_raising_torque",
        name: "Torque to Raise Load (Square Thread)",
        canonicalTex: "T_R = \\frac{W d_m}{2}\\tan\\alpha_R",
        formula: "T_raise = W * d_m / 2 * tan(alpha_raise)"
    }),
    defineRelation({
        id: "eq_thread_power_lowering_torque",
        name: "Torque to Lower Load (Square Thread)",
        canonicalTex: "T_L = \\frac{W d_m}{2}\\tan\\alpha_L",
        formula: "T_lower = W * d_m / 2 * tan(alpha_lower)"
    }),
    defineRelation({
        id: "eq_thread_power_efficiency",
        name: "Raising Efficiency",
        canonicalTex: "\\eta = \\frac{Wl}{T_R\\theta_c}",
        formula: "eta = W * lead / (T_raise * theta_cycle)",
        requiredUnits: { W: "N", lead: "m", T_raise: "N-m", theta_cycle: "rad", eta: "dimless" }
    }),
    defineRelation({
        id: "eq_thread_power_locking_margin",
        name: "Self-Locking Criterion",
        canonicalTex: "m_{lock} = \\mu - \\tan\\lambda",
        formula: "m_lock = mu - tan(lambda)"
    })
]);

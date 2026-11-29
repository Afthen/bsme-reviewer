/**
 * Square-thread mechanics with thrust-collar friction explicitly excluded.
 *
 * Reference: Budynas & Nisbett, Shigley's Mechanical Engineering Design,
 * 10th ed., §8-2, Eqs. (8-1)–(8-4): raising/lowering torque, self-locking,
 * and raising efficiency.
 */
import { defineRelation, compileRelations } from "../../../../../core/relation_builder.js";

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
    id: "eq_thread_power_raising_torque",
    name: "Torque to Raise Load (Square Thread)",
    canonicalTex: "T_R = \\frac{W d_m}{2}\\left(\\frac{l+\\pi\\mu d_m}{\\pi d_m-\\mu l}\\right)",
    formula: "T_raise = W * d_m / 2 * ((lead + pi * mu * d_m) / (pi * d_m - mu * lead))"
  }),
  defineRelation({
    id: "eq_thread_power_lowering_torque",
    name: "Torque to Lower Load (Square Thread)",
    canonicalTex: "T_L = \\frac{W d_m}{2}\\left(\\frac{\\pi\\mu d_m-l}{\\pi d_m+\\mu l}\\right)",
    formula: "T_lower = W * d_m / 2 * ((pi * mu * d_m - lead) / (pi * d_m + mu * lead))"
  }),
  defineRelation({
    id: "eq_thread_power_efficiency",
    name: "Raising Efficiency",
    canonicalTex: "\\eta = \\frac{Wl}{2\\pi T_R}",
    formula: "eta = W * lead / (2 * pi * T_raise)"
  }),
  defineRelation({
    id: "eq_thread_power_locking_margin",
    name: "Self-Locking Criterion",
    canonicalTex: "m_{lock} = \\mu - \\tan\\lambda",
    formula: "m_lock = mu - tan(lambda)"
  })
]);

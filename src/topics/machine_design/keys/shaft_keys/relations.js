/**
 * Sunk-key load paths.
 *
 * Reference: R.S. Khurmi & J.K. Gupta, A Textbook of Machine Design,
 * §13.9 "Strength of a Sunk Key", p. 475. The model neglects fit stresses and
 * assumes uniform force distribution along the engaged key length with half-
 * height bearing area. Independent published oracle: Shigley's Mechanical
 * Engineering Design, 10th ed., Ch. 18, Case Study Part 8, "Key Design".
 * The Shigley example is a square 3/8-in key in 1020 CD steel (S_y = 57 ksi),
 * with T = 3240 lbf-in, d_s = 1.625 in, L_k = 0.75 in, and design factor 2.
 * Source extract: https://www.mechfamily-ju.com/storage/images/files/file_1731443577xeDvd.pdf#page=963
 */
import { defineRelation, compileRelations } from "../../../../core/knowledge/relation_builder.js";
export const SHAFT_KEYS_RELATIONS = compileRelations([
    defineRelation({
        id: "eq_keys_tangential_force",
        name: "Torque and Tangential Key Force",
        canonicalTex: "T = F_t \\frac{d_s}{2}",
        formula: "T = F_t * d_s / 2"
    }),
    defineRelation({
        id: "eq_keys_shear_stress",
        name: "Sunk-Key Direct Shear Stress",
        canonicalTex: "\\tau_k = \\frac{F_t}{b L_k}",
        formula: "tau_k = F_t / (b * L_k)"
    }),
    defineRelation({
        id: "eq_keys_bearing_stress",
        name: "Sunk-Key Bearing (Crushing) Stress",
        canonicalTex: "\\sigma_c = \\frac{2 F_t}{h L_k}",
        formula: "sigma_c = 2 * F_t / (h * L_k)"
    }),
    defineRelation({
        id: "eq_keys_allowable_shear",
        name: "Allowable Shear Stress",
        canonicalTex: "\\tau_{allow} = \\frac{S_{sy}}{n_d}",
        formula: "tau_allow = S_sy / n_d"
    }),
    defineRelation({
        id: "eq_keys_allowable_bearing",
        name: "Allowable Bearing Stress",
        canonicalTex: "\\sigma_{allow} = \\frac{S_y}{n_d}",
        formula: "sigma_allow = S_y / n_d"
    }),
    defineRelation({
        id: "eq_keys_shear_capacity",
        name: "Key Torque Capacity in Shear",
        canonicalTex: "T_{shear} = \\frac{\\tau_{allow} b L_k d_s}{2}",
        formula: "T_shear = tau_allow * b * L_k * d_s / 2"
    }),
    defineRelation({
        id: "eq_keys_bearing_capacity",
        name: "Key Torque Capacity in Bearing",
        canonicalTex: "T_{crush} = \\frac{\\sigma_{allow} h L_k d_s}{4}",
        formula: "T_crush = sigma_allow * h * L_k * d_s / 4"
    }),
    defineRelation({
        id: "eq_keys_required_shear_length",
        name: "Required Key Length from Shear",
        canonicalTex: "L_{shear} = \\frac{F_t}{\\tau_{allow} b}",
        formula: "L_shear = F_t / (tau_allow * b)"
    }),
    defineRelation({
        id: "eq_keys_required_bearing_length",
        name: "Required Key Length from Bearing",
        canonicalTex: "L_{crush} = \\frac{2F_t}{\\sigma_{allow} h}",
        formula: "L_crush = 2 * F_t / (sigma_allow * h)"
    }),
    defineRelation({
        id: "eq_keys_shear_factor_safety",
        name: "Actual Shear Factor of Safety",
        canonicalTex: "n_{shear} = \\frac{S_{sy}}{\\tau_k}",
        formula: "n_shear = S_sy / tau_k"
    }),
    defineRelation({
        id: "eq_keys_bearing_factor_safety",
        name: "Actual Bearing Factor of Safety",
        canonicalTex: "n_{crush} = \\frac{S_y}{\\sigma_c}",
        formula: "n_crush = S_y / sigma_c"
    })
]);

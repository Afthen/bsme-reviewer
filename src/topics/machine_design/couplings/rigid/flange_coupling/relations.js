/**
 * Flange coupling load paths and nominal component stresses.
 * Relations use design torque; key and fastener strength checks are delegated.
 */
import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
import { COUPLING_BASE_RELATIONS } from "@topics/machine_design/couplings/common/relations.js";
export const FLANGE_COUPLING_RELATIONS = compileRelations([
    ...COUPLING_BASE_RELATIONS,
    defineRelation({
        id: "eq_coupling_flange_bolt_radius", name: "Flange Bolt-Circle Radius",
        canonicalTex: "r_b = \\frac{D_{pc}}{2}", formula: "r_b_f = D_pc_f / 2"
    }),
    defineRelation({
        id: "eq_coupling_flange_bolt_load", name: "Tangential Force per Flange Bolt",
        canonicalTex: "F_b = \\frac{T_{des}}{N_b r_b}",
        formula: "F_b = T_des / (N_b * r_b_f)"
    }),
    defineRelation({
        id: "eq_coupling_flange_bolt_area", name: "Circular Flange Bolt Shear Area",
        canonicalTex: "A_b = \\frac{\\pi d_b^2}{4}",
        formula: "A_b = (pi * (d_b^2)) / 4"
    }),
    defineRelation({
        id: "eq_coupling_flange_bolt_stress", name: "Nominal Flange Bolt Shear Stress",
        canonicalTex: "\\tau_b = \\frac{F_b}{A_b}", formula: "tau_b = F_b / A_b"
    }),
    defineRelation({
        id: "eq_coupling_flange_hub_polar", name: "Annular Flange Hub Polar Moment",
        canonicalTex: "J_h = \\frac{\\pi(D_h^4-d_{sh}^4)}{32}",
        formula: "J_h = (pi * ((D_h^4) - (d_sh^4))) / 32"
    }),
    defineRelation({
        id: "eq_coupling_flange_hub_stress", name: "Nominal Flange Hub Torsional Shear Stress",
        canonicalTex: "\\tau_h = \\frac{T_{des}(D_h/2)}{J_h}",
        formula: "tau_h = (T_des * (D_h / 2)) / J_h"
    }),
    defineRelation({
        id: "eq_coupling_flange_web_stress", name: "Nominal Flange-Hub Junction Shear Stress",
        canonicalTex: "\\tau_f = \\frac{2T_{des}}{\\pi D_h^2 t_f}",
        formula: "tau_f = (2 * T_des) / (pi * (D_h^2) * t_f)"
    }),
    defineRelation({
        id: "eq_coupling_flange_key_force", name: "Tangential Force Transmitted Through Hub Key",
        canonicalTex: "F_{key} = \\frac{2T_{des}}{d_{sh}}",
        formula: "F_key = (2 * T_des) / d_sh"
    })
]);

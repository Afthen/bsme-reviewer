/**
 * Bushed-pin mechanics under equal pin-load sharing and nominal stresses.
 */
import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
import { COUPLING_BASE_RELATIONS } from "@topics/machine_design/couplings/common/relations.js";
export const BUSHED_PIN_COUPLING_RELATIONS = compileRelations([
    ...COUPLING_BASE_RELATIONS,
    defineRelation({
        id: "eq_coupling_pin_circle_radius", name: "Bushed-Pin Circle Radius",
        canonicalTex: "r_p = \\frac{D_{pc,p}}{2}", formula: "r_pin = D_pc_pin / 2"
    }),
    defineRelation({
        id: "eq_coupling_pin_load", name: "Tangential Force per Bushed Pin",
        canonicalTex: "F_p = \\frac{T_{des}}{N_p r_p}",
        formula: "F_pin = T_des / (N_pin * r_pin)"
    }),
    defineRelation({
        id: "eq_coupling_pin_area", name: "Circular Pin Shear Area",
        canonicalTex: "A_p = \\frac{\\pi d_p^2}{4}",
        formula: "A_pin = (pi * (d_pin^2)) / 4"
    }),
    defineRelation({
        id: "eq_coupling_pin_shear", name: "Nominal Pin Shear Stress",
        canonicalTex: "\\tau_p = \\frac{F_p}{A_p}", formula: "tau_pin = F_pin / A_pin"
    }),
    defineRelation({
        id: "eq_coupling_pin_bending_moment", name: "Pin Bending Moment from Bush Offset",
        canonicalTex: "M_p = F_p e_p", formula: "M_pin = F_pin * e_pin"
    }),
    defineRelation({
        id: "eq_coupling_pin_section_modulus", name: "Circular Pin Flexural Section Modulus",
        canonicalTex: "Z_p = \\frac{\\pi d_p^3}{32}",
        formula: "Z_pin = (pi * (d_pin^3)) / 32"
    }),
    defineRelation({
        id: "eq_coupling_pin_bending", name: "Nominal Pin Bending Stress",
        canonicalTex: "\\sigma_p = \\frac{M_p}{Z_p}", formula: "sigma_pin = M_pin / Z_pin"
    }),
    defineRelation({
        id: "eq_coupling_bush_bearing", name: "Projected Bearing Pressure in Bush",
        canonicalTex: "p_b = \\frac{F_p}{d_p L_b}",
        formula: "p_bush = F_pin / (d_pin * L_bush)"
    })
]);

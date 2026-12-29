/**
 * Linear torsional spring model for the flexible element's elastic response.
 * Actual stiffness and damping are element- and manufacturer-dependent.
 */
import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
import { COUPLING_BASE_RELATIONS } from "@topics/machine_design/couplings/common/relations.js";
export const FLEXIBLE_TORSION_RELATIONS = compileRelations([
    ...COUPLING_BASE_RELATIONS,
    defineRelation({
        id: "eq_coupling_flex_torsion", name: "Flexible Element Torque-Twist Relation",
        canonicalTex: "T_{des} = k_{tc} \\theta_c",
        formula: "T_des = k_tc * theta_twist"
    }),
    defineRelation({
        id: "eq_coupling_flex_energy", name: "Elastic Energy Stored in Flexible Element",
        canonicalTex: "U_c = \\frac{1}{2}T_{des}\\theta_c",
        formula: "U_cpl = (T_des * theta_twist) / 2"
    })
]);

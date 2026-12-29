/**
 * Coupling-wide operating relationships. Shared shaft relationships are reused.
 */
import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
import { EQ_BASE_SHAFT_OMEGA, EQ_BASE_SHAFT_POWER } from "@topics/machine_design/common/shaft_base_relations.js";
export const COUPLING_BASE_RELATIONS = compileRelations([
    EQ_BASE_SHAFT_OMEGA,
    EQ_BASE_SHAFT_POWER,
    defineRelation({
        id: "eq_base_coupling_design_torque",
        name: "Coupling Design Torque from Application Factor",
        canonicalTex: "T_{des} = K_s T",
        formula: "T_des = K_s * T"
    })
]);

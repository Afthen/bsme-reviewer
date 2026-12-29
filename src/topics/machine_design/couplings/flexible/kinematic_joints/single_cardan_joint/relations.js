/**
 * Single Cardan joint kinematic velocity ratio.
 * Angles are measured in degrees; a single joint does not provide constant output speed.
 * Independent kinematic basis: tan(theta_out) = cos(beta) tan(theta_in); differentiating
 * the yoke-coordinate map gives d(theta_out)/d(theta_in) = cos(beta) /
 * (1 - sin(beta)^2 sin(theta_in)^2).
 */
import { defineRelation, compileRelations } from "@core/knowledge/relation_builder.js";
import { COUPLING_BASE_RELATIONS } from "@topics/machine_design/couplings/common/relations.js";
export const UNIVERSAL_JOINT_RELATIONS = compileRelations([
    ...COUPLING_BASE_RELATIONS,
    defineRelation({
        id: "eq_coupling_universal_velocity_ratio",
        name: "Single Hooke's Joint Instantaneous Velocity Ratio",
        canonicalTex: "R_v = \\frac{\\cos\\beta}{1-\\sin^2\\beta\\sin^2\\theta_{in}}",
        formula: "R_v = cos(beta) / (1 - ((sin(beta)^2) * (sin(theta_in)^2)))"
    }),
    defineRelation({
        id: "eq_coupling_universal_output_speed",
        name: "Universal Joint Output Angular Velocity",
        canonicalTex: "\\omega_{out} = R_v \\omega_{in}",
        formula: "omega_out = R_v * omega_in"
    })
]);

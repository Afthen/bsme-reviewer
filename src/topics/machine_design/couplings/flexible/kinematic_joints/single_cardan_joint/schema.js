/**
 * Variables for the instantaneous velocity ratio of a single Hooke's joint.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { COUPLING_BASE_VARS } from "@topics/machine_design/couplings/common/schema.js";
export const UNIVERSAL_JOINT_VARS_DB = Object.freeze({
    ...COUPLING_BASE_VARS,
    beta: {
        name: "Universal Joint Operating Angle", symbol: "\\beta",
        dimension: DIMENSIONS.ANGLE, unit: "°",
        domain: { min: 0, minInclusive: true, max: 90, maxInclusive: false },
        nameAliases: ["Universal Joint Operating Angle"], symbolAliases: ["\\beta"],
        aliases: ["Universal Joint Operating Angle", "Joint Operating Angle"]
    },
    theta_in: {
        name: "Input Yoke Angular Position", symbol: "\\theta_{in}",
        dimension: DIMENSIONS.ANGLE, unit: "°",
        nameAliases: ["Input Yoke Angular Position"], symbolAliases: ["\\theta_{in}"],
        aliases: ["Input Yoke Angular Position", "Input Yoke Angle"]
    },
    R_v: {
        name: "Instantaneous Universal Joint Velocity Ratio", symbol: "R_v",
        dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless",
        nameAliases: ["Instantaneous Universal Joint Velocity Ratio"], symbolAliases: ["R_v"],
        aliases: ["Instantaneous Universal Joint Velocity Ratio", "Universal Joint Velocity Ratio"]
    },
    omega_in: {
        name: "Universal Joint Input Angular Velocity", symbol: "\\omega_{in}",
        dimension: DIMENSIONS.ROT_SPEED, unit: "rad/s",
        nameAliases: ["Universal Joint Input Angular Velocity"], symbolAliases: ["\\omega_{in}"],
        aliases: ["Universal Joint Input Angular Velocity", "Driving Joint Angular Velocity"]
    },
    omega_out: {
        name: "Universal Joint Output Angular Velocity", symbol: "\\omega_{out}",
        dimension: DIMENSIONS.ROT_SPEED, unit: "rad/s",
        nameAliases: ["Universal Joint Output Angular Velocity"], symbolAliases: ["\\omega_{out}"],
        aliases: ["Universal Joint Output Angular Velocity", "Driven Joint Angular Velocity"]
    }
});

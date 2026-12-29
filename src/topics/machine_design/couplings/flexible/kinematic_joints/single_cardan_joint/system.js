/**
 * Independent single-Cardan kinematic ground truth at a fixed input angle.
 */
import { UNIVERSAL_JOINT_VARS_DB } from "@topics/machine_design/couplings/flexible/kinematic_joints/single_cardan_joint/schema.js";
import { createCouplingBaseState } from "@topics/machine_design/couplings/common/system_base.js";
import { convertUnitValue } from "@cas/units/index.js";
/**
 * Instantaneous speed ratio from the derivative of the Cardan yoke mapping.
 * The operating angle is restricted to [0°, 90°); 90° is a singular joint
 * configuration. Input-yoke position is periodic and may be any finite angle.
 */
export function calculateCardanVelocityRatio(betaDegrees, thetaDegrees) {
    if (!Number.isFinite(betaDegrees) || betaDegrees < 0 || betaDegrees >= 90) {
        throw new RangeError("Cardan operating angle beta must be finite and satisfy 0 <= beta < 90 degrees.");
    }
    if (!Number.isFinite(thetaDegrees)) {
        throw new RangeError("Cardan input-yoke angle must be finite.");
    }
    const betaRad = convertUnitValue(betaDegrees, "°", "rad");
    const inputRad = convertUnitValue(thetaDegrees, "°", "rad");
    const denominator = 1 - (Math.sin(betaRad) ** 2) * (Math.sin(inputRad) ** 2);
    if (!(denominator > 0)) {
        throw new RangeError("Cardan kinematics are singular at this operating configuration.");
    }
    return Math.cos(betaRad) / denominator;
}
export function createUniversalJointSystem({ sys = "SI" } = {}) {
    const base = createCouplingBaseState({ sys });
    const beta = 20.0;
    const theta_in = 35.0;
    const omega_in = sys === "US" ? 150.0 : 100.0;
    const R_v = calculateCardanVelocityRatio(beta, theta_in);
    const omega_out = R_v * omega_in;
    const _u = {
        ...base._u, beta: "°", theta_in: "°", R_v: "dimless",
        omega_in: "rad/s", omega_out: "rad/s"
    };
    const _names = Object.fromEntries(Object.entries(UNIVERSAL_JOINT_VARS_DB).map(([key, meta]) => [
        key, meta.nameAliases?.[0] || meta.name
    ]));
    return { ...base, beta, theta_in, R_v, omega_in, omega_out, _names, _u };
}

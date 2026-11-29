/**
 * Independent single-Cardan kinematic ground truth at a fixed input angle.
 */
import { UNIVERSAL_JOINT_VARS_DB } from "./schema.js";
import { createCouplingBaseState } from "../../../common/system_base.js";
import { convertUnitValue } from "../../../../../../cas/units/index.js";
export function createUniversalJointSystem({ sys = "SI" } = {}) {
  const base = createCouplingBaseState({ sys });
  const beta = 20.0;
  const theta_in = 35.0;
  const omega_in = sys === "US" ? 150.0 : 100.0;
  const betaRad = convertUnitValue(beta, "°", "rad");
  const inputRad = convertUnitValue(theta_in, "°", "rad");
  const R_v = Math.cos(betaRad) /
    (1 - (Math.sin(betaRad) ** 2) * (Math.sin(inputRad) ** 2));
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

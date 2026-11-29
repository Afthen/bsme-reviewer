/**
 * Independent preloaded-joint ground truth (one bolt; axial tension only).
 */
import { PRELOADED_JOINT_VARS_DB } from "./schema.js";

const LBF_PER_N = 0.22480894387096;
const PSI_PER_MPA = 145.0377377302;
const IN2_PER_MM2 = 1 / (25.4 * 25.4);
const LBF_PER_IN_PER_N_PER_MM = 5.7101471547;

export function createPreloadedJointSystem({ sys = "SI" } = {}) {
  const isUS = sys === "US";
  const k_b = isUS ? 200000 * LBF_PER_IN_PER_N_PER_MM : 200000; // N/mm equivalent
  const k_m = isUS ? 800000 * LBF_PER_IN_PER_N_PER_MM : 800000;
  const C = k_b / (k_b + k_m);
  const F_i = isUS ? 30000 * LBF_PER_N : 30000;
  const P = isUS ? 10000 * LBF_PER_N : 10000;
  const F_b = F_i + C * P;
  const F_m = F_i - (1 - C) * P;
  const P_sep = F_i / (1 - C);
  const A_t = isUS ? 245 * IN2_PER_MM2 : 245; // selected-thread tensile-stress area
  const S_p = isUS ? 600 * PSI_PER_MPA : 600;
  const F_p = S_p * A_t;
  const sigma_b = F_b / A_t;
  const n_p = F_p / F_b;
  const n_sep = P_sep / P;

  const _u = isUS ? {
    k_b: "lb_f/in", k_m: "lb_f/in", C: "dimless",
    F_i: "lb_f", P: "lb_f", F_b: "lb_f", F_m: "lb_f", P_sep: "lb_f",
    A_t: "in^2", S_p: "psi", F_p: "lb_f", sigma_b: "psi",
    n_p: "dimless", n_sep: "dimless"
  } : {
    k_b: "N/mm", k_m: "N/mm", C: "dimless",
    F_i: "N", P: "N", F_b: "N", F_m: "N", P_sep: "N",
    A_t: "mm^2", S_p: "MPa", F_p: "N", sigma_b: "MPa",
    n_p: "dimless", n_sep: "dimless"
  };
  const values = { k_b, k_m, C, F_i, P, F_b, F_m, P_sep, A_t, S_p, F_p, sigma_b, n_p, n_sep };
  const _names = Object.fromEntries(Object.entries(PRELOADED_JOINT_VARS_DB)
    .map(([key, meta]) => [key, meta.nameAliases?.[0] || meta.name]));
  return { sys, ...values, _u, _names };
}

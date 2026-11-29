/**
 * Independent shaft-key ground truth (illustrative steel sunk-key case).
 */
import { SHAFT_KEYS_VARS_DB } from "./schema.js";

const PSI_PER_MPA = 145.0377377302;
const LBF_PER_N = 0.22480894387096;
const IN_PER_MM = 1 / 25.4;
const LBIN_PER_NM = 8.8507457913272;

export function createShaftKeysSystem({ sys = "SI" } = {}) {
  const isUS = sys === "US";
  // Material inputs are illustrative values, not a claim about a universal key grade.
  const n_d = 2;
  const S_y = isUS ? 350 * PSI_PER_MPA : 350; // MPa-equivalent yield input
  const S_sy = 0.577 * S_y; // von Mises shear-yield estimate, sqrt(1/3) * S_y
  const d_s = isUS ? 40 * IN_PER_MM : 40;
  const b = isUS ? 12 * IN_PER_MM : 12;
  const h = isUS ? 8 * IN_PER_MM : 8;
  const L_k = isUS ? 50 * IN_PER_MM : 50;
  const T = isUS ? 600 * LBIN_PER_NM : 600;
  const F_t = 2 * T / (isUS ? d_s : d_s / 1000);
  const tau_k = F_t / (b * L_k);
  const sigma_c = 2 * F_t / (h * L_k);
  const tau_allow = S_sy / n_d;
  const sigma_allow = S_y / n_d;
  const T_shear = isUS
    ? tau_allow * b * L_k * d_s / 2
    : tau_allow * b * L_k * d_s / 2 / 1000;
  const T_crush = isUS
    ? sigma_allow * h * L_k * d_s / 4
    : sigma_allow * h * L_k * d_s / 4 / 1000;
  const L_shear = F_t / (tau_allow * b);
  const L_crush = 2 * F_t / (sigma_allow * h);
  const n_shear = S_sy / tau_k;
  const n_crush = S_y / sigma_c;

  const _u = isUS ? {
    T: "lb-in", F_t: "lb_f", d_s: "in", b: "in", h: "in", L_k: "in",
    tau_k: "psi", sigma_c: "psi", S_sy: "psi", S_y: "psi",
    n_d: "dimless", tau_allow: "psi", sigma_allow: "psi",
    T_shear: "lb-in", T_crush: "lb-in", L_shear: "in", L_crush: "in",
    n_shear: "dimless", n_crush: "dimless"
  } : {
    T: "N-m", F_t: "N", d_s: "mm", b: "mm", h: "mm", L_k: "mm",
    tau_k: "MPa", sigma_c: "MPa", S_sy: "MPa", S_y: "MPa",
    n_d: "dimless", tau_allow: "MPa", sigma_allow: "MPa",
    T_shear: "N-m", T_crush: "N-m", L_shear: "mm", L_crush: "mm",
    n_shear: "dimless", n_crush: "dimless"
  };

  const values = {
    T, F_t, d_s, b, h, L_k, tau_k, sigma_c, S_sy, S_y, n_d,
    tau_allow, sigma_allow, T_shear, T_crush, L_shear, L_crush,
    n_shear, n_crush
  };
  const _names = Object.fromEntries(Object.entries(SHAFT_KEYS_VARS_DB)
    .map(([key, meta]) => [key, meta.nameAliases?.[0] || meta.name]));
  return { sys, ...values, _u, _names };
}

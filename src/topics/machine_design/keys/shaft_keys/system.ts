/**
 * Independent shaft-key ground truth (illustrative steel sunk-key cases).
 * The modeled load path assumes uniform tangential force over the engaged key
 * length and the elementary half-height bearing area; it omits fit stress,
 * nonuniform contact, rounded-end effective length, fatigue, and keyway effects.
 * Shigley Case Study Part 8 is used only as an independent test oracle; it does
 * not replace these generated SI/US fixtures.
 */
import { SHAFT_KEYS_VARS_DB } from "@topics/machine_design/keys/shaft_keys/schema.js";
import { convertUnitValue } from "@cas/units/index.js";

type UnitSystem = "SI" | "US";
interface ShaftKeysSystemOptions { readonly sys?: UnitSystem; }

export function createShaftKeysSystem({ sys = "SI" }: ShaftKeysSystemOptions = {}) {
  const isUS = sys === "US";
  const n_d = 2;
  // Representative steel yield inputs; S_sy follows the von Mises criterion.
  const S_y = isUS ? 50000 : 350; // psi or MPa
  const S_sy = Math.sqrt(1 / 3) * S_y;
  // Standardized illustrative geometry and torque are specified natively per system.
  const d_s = isUS ? 1.5 : 40; // in or mm
  const b = isUS ? 0.5 : 12; // in or mm
  const h = isUS ? 0.3125 : 8; // in or mm
  const L_k = isUS ? 2.0 : 50; // in or mm
  const T = isUS ? 5000 : 600; // lb-in or N-m
  const shaftDiameter = isUS ? d_s : convertUnitValue(d_s, "mm", "m");
  const F_t = 2 * T / shaftDiameter;
  const tau_k = F_t / (b * L_k);
  const sigma_c = 2 * F_t / (h * L_k);
  const tau_allow = S_sy / n_d;
  const sigma_allow = S_y / n_d;
  const T_shear = isUS
    ? tau_allow * b * L_k * d_s / 2
    : convertUnitValue(tau_allow * b * L_k * d_s / 2, "N-mm", "N-m");
  const T_crush = isUS
    ? sigma_allow * h * L_k * d_s / 4
    : convertUnitValue(sigma_allow * h * L_k * d_s / 4, "N-mm", "N-m");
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
  const _names: Readonly<Record<string, string>> = Object.fromEntries(
    Object.entries(SHAFT_KEYS_VARS_DB).map(([key, meta]) => [key, meta.nameAliases?.[0] ?? meta.name ?? key])
  );
  return { sys, ...values, _u, _names };
}

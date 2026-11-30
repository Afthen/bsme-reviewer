/**
 * Thin-walled cylindrical vessel ground truth, calculated canonically in SI.
 * US output is a representation projection; the physical model is shared.
 */
import { THIN_WALLED_CYLINDERS_VARS_DB } from "./schema.js";
import { projectTopicSystem } from "../../../../core/topic_system_projection.js";
import { convertUnitValue } from "../../../../cas/units/index.js";

const US_UNITS = Object.freeze({
  D_i: "in", D_o: "in", D_m: "in", r_i: "in", r_o: "in",
  t: "in", L: "in", c_a: "in", t_nom: "in",
  p_i: "psi", sigma_h: "psi", sigma_L: "psi",
  tau_max_in: "psi", tau_max: "psi", F_L: "kip",
  E: "ksi", nu: "dimless", delta_D: "in", delta_L: "in",
  S_y: "ksi", n_s: "dimless", sigma_allow: "ksi"
});

export function createThinWalledCylindersSystem({ sys = "SI" } = {}) {
  const E = 200.0; // GPa, ASTM A516 Grade 70
  const nu = 0.30;
  const S_y = 260.0; // MPa
  const D_i = 2000.0; // mm
  const t = 12.0; // mm
  const c_a = 3.0; // mm
  const L = 6000.0; // mm
  const p_i = 1.8; // MPa

  const r_i = D_i / 2;
  const r_o = r_i + t;
  const D_o = 2 * r_o;
  const D_m = (D_i + D_o) / 2;
  const t_nom = t + c_a;

  const sigma_h = (p_i * r_i) / t;
  const sigma_L = (p_i * r_i) / (2 * t);
  const tau_max_in = (sigma_h - sigma_L) / 2;
  const tau_max = sigma_h / 2;
  const F_L = convertUnitValue(p_i * Math.PI * (r_i ** 2), "N", "kN");

  const E_MPa = convertUnitValue(E, "GPa", "MPa");
  const delta_D = (D_i * (sigma_h - nu * sigma_L)) / E_MPa;
  const delta_L = (L * (sigma_L - nu * sigma_h)) / E_MPa;
  const n_s = S_y / sigma_h;
  const sigma_allow = S_y / n_s;

  return projectTopicSystem(THIN_WALLED_CYLINDERS_VARS_DB, {
    D_i, D_o, D_m, r_i, r_o, t, L, c_a, t_nom, p_i,
    sigma_h, sigma_L, tau_max_in, tau_max, F_L,
    E, nu, delta_D, delta_L, S_y, n_s, sigma_allow
  }, sys, US_UNITS);
}

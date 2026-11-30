/**
 * Thin-walled spherical vessel ground truth, calculated canonically in SI.
 * US output is a representation projection; the physical model is shared.
 */
import { THIN_WALLED_SPHERES_VARS_DB } from "./schema.js";
import { projectTopicSystem } from "../../../../core/topic_system_projection.js";
import { convertUnitValue } from "../../../../cas/units/index.js";

const US_UNITS = Object.freeze({
  D_i: "in", D_o: "in", D_m: "in", r_i: "in", r_o: "in",
  t: "in", c_a: "in", t_nom: "in", p_i: "psi",
  sigma_s: "psi", tau_max: "psi", F_sep: "kip",
  E: "ksi", nu: "dimless", delta_D: "in",
  S_y: "ksi", n_s: "dimless", sigma_allow: "ksi"
});

export function createThinWalledSpheresSystem({ sys = "SI" } = {}) {
  const E = 200.0; // GPa, ASTM A516 Grade 70
  const nu = 0.30;
  const S_y = 260.0; // MPa
  const D_i = 1200.0; // mm
  const t = 12.0; // mm
  const c_a = 3.0; // mm
  const p_i = 3.0; // MPa

  const r_i = D_i / 2;
  const r_o = r_i + t;
  const D_o = 2 * r_o;
  const D_m = (D_i + D_o) / 2;
  const t_nom = t + c_a;

  const sigma_s = (p_i * r_i) / (2 * t);
  const tau_max = sigma_s / 2;
  const F_sep = convertUnitValue(p_i * Math.PI * (r_i ** 2), "N", "kN");

  const E_MPa = convertUnitValue(E, "GPa", "MPa");
  const delta_D = (D_i * sigma_s * (1 - nu)) / E_MPa;
  const n_s = S_y / sigma_s;
  const sigma_allow = S_y / n_s;

  return projectTopicSystem(THIN_WALLED_SPHERES_VARS_DB, {
    D_i, D_o, D_m, r_i, r_o, t, c_a, t_nom, p_i,
    sigma_s, tau_max, F_sep, E, nu, delta_D, S_y, n_s, sigma_allow
  }, sys, US_UNITS);
}

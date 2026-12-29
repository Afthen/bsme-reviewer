/**
 * Thin-walled spherical vessel ground truth.
 *
 * The SI and US cases retain their own source dimensions, pressure, and
 * material inputs. US inputs are normalized at the boundary; the shared
 * spherical-shell model is evaluated in canonical SI before output projection.
 */
import { THIN_WALLED_SPHERES_VARS_DB } from "@topics/machine_design/pressure_vessels/thin_walled_spheres/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import { convertUnitValue } from "@cas/units/index.js";
const US_UNITS = Object.freeze({
    D_i: "in", D_o: "in", D_m: "in", r_i: "in", r_o: "in",
    t: "in", c_a: "in", t_nom: "in", p_i: "psi",
    sigma_s: "psi", tau_max: "psi", F_sep: "kip",
    E: "ksi", nu: "dimless", delta_D: "in",
    S_y: "ksi", n_s: "dimless", sigma_allow: "ksi"
});
export function createThinWalledSpheresSystem({ sys = "SI" } = {}) {
    const isUS = sys === "US";
    const source = isUS
        ? {
            E: convertUnitValue(29000, "ksi", "GPa"),
            nu: 0.30,
            S_y: convertUnitValue(38, "ksi", "MPa"),
            D_i: convertUnitValue(48, "in", "mm"),
            t: convertUnitValue(0.50, "in", "mm"),
            c_a: convertUnitValue(0.125, "in", "mm"),
            p_i: convertUnitValue(500, "psi", "MPa")
        }
        : {
            E: 200,
            nu: 0.30,
            S_y: 260,
            D_i: 1200,
            t: 12,
            c_a: 3,
            p_i: 3
        };
    const { E, nu, S_y, D_i, t, c_a, p_i } = source;
    const r_i = D_i / 2;
    const r_o = r_i + t;
    const D_o = 2 * r_o;
    const D_m = (D_i + D_o) / 2;
    const t_nom = t + c_a;
    const sigma_s = (p_i * r_i) / (2 * t);
    const tau_max = sigma_s / 2;
    const F_sep = convertUnitValue(p_i * Math.PI * r_i ** 2, "N", "kN");
    const E_MPa = convertUnitValue(E, "GPa", "MPa");
    const delta_D = (D_i * sigma_s * (1 - nu)) / E_MPa;
    const n_s = S_y / sigma_s;
    const sigma_allow = S_y / n_s;
    const values = {
        D_i, D_o, D_m, r_i, r_o, t, c_a, t_nom, p_i,
        sigma_s, tau_max, F_sep, E, nu, delta_D, S_y, n_s, sigma_allow
    };
    return projectTopicSystem(THIN_WALLED_SPHERES_VARS_DB, values, sys, US_UNITS);
}

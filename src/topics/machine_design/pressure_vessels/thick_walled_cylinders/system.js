/**
 * Thick-walled cylinder ground truth using Lamé theory.
 *
 * The SI and US scenarios retain separate illustrative material, geometry, and
 * pressure inputs. US inputs are normalized to SI before shared equations.
 * sigma_r_i is stored as the positive magnitude of compressive radial stress;
 * the signed tensor component at the bore is -p_i. Consequently, the maximum
 * shear calculation uses hoop tension minus signed radial compression.
 */
import { THICK_WALLED_CYLINDERS_VARS_DB } from "@topics/machine_design/pressure_vessels/thick_walled_cylinders/schema.js";
import { convertUnitValue } from "@cas/units/index.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
const US_UNITS = Object.freeze({
    D_i: "in", D_o: "in", r_i: "in", r_o: "in", t: "in",
    p_i: "psi", sigma_t_i: "psi", sigma_t_o: "psi",
    sigma_r_i: "psi", sigma_L: "psi", tau_max_i: "psi",
    E: "ksi", nu: "dimless", u_o: "in", delta_D_o: "in",
    S_y: "ksi", n_s: "dimless", sigma_allow: "ksi"
});
export function createThickWalledCylindersSystem({ sys = "SI" } = {}) {
    const source = sys === "US"
        ? {
            E: convertUnitValue(29500.0, "ksi", "GPa"),
            S_y: convertUnitValue(65.0, "ksi", "MPa"),
            nu: 0.30,
            r_i: convertUnitValue(4.0, "in", "mm"),
            r_o: convertUnitValue(8.0, "in", "mm"),
            p_i: convertUnitValue(10000.0, "psi", "MPa")
        }
        : {
            E: 205.0, // GPa
            S_y: 450.0, // MPa
            nu: 0.30,
            r_i: 100.0, // mm
            r_o: 200.0, // mm
            p_i: 60.0 // MPa
        };
    const { E, S_y, nu, r_i, r_o, p_i } = source;
    const D_i = 2 * r_i;
    const D_o = 2 * r_o;
    const t = r_o - r_i;
    const ro2 = r_o ** 2;
    const ri2 = r_i ** 2;
    const diff = ro2 - ri2;
    const sum = ro2 + ri2;
    const sigma_t_i = (p_i * sum) / diff;
    const sigma_t_o = (2 * p_i * ri2) / diff;
    const sigma_r_i = p_i;
    const sigma_L = (p_i * ri2) / diff;
    const tau_max_i = (sigma_t_i + sigma_r_i) / 2;
    const E_MPa = convertUnitValue(E, "GPa", "MPa");
    const u_o = (r_o * sigma_t_o * (2 - nu)) / (2 * E_MPa);
    const delta_D_o = 2 * u_o;
    const n_s = S_y / sigma_t_i;
    const sigma_allow = S_y / n_s;
    return projectTopicSystem(THICK_WALLED_CYLINDERS_VARS_DB, {
        D_i, D_o, r_i, r_o, t, p_i, nu,
        sigma_t_i, sigma_t_o, sigma_r_i, sigma_L, tau_max_i,
        E, u_o, delta_D_o, S_y, n_s, sigma_allow
    }, sys, US_UNITS);
}

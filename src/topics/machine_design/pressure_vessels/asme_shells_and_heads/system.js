/**
 * ASME Section VIII Division 1 shell and formed-head ground truth.
 *
 * The SI and US scenarios retain their original source inputs. US values are
 * normalized to SI before evaluating the shared UG-27/UG-32/UG-34 equations.
 */
import { ASME_SHELLS_AND_HEADS_VARS_DB } from "@topics/machine_design/pressure_vessels/asme_shells_and_heads/schema.js";
import { convertUnitValue } from "@cas/units/index.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
const US_UNITS = Object.freeze({
    P_des: "psi", S_allow: "psi", E_w: "dimless",
    D_i: "in", r_i: "in", c_a: "in", t_nom: "in",
    t_cyl_h: "in", t_cyl_L: "in", t_hemi: "in",
    t_ellip: "in", t_tori: "in", L_c: "in",
    t_cone: "in", alpha: "°", t_flat: "in",
    C_fac: "dimless", d_c: "in"
});
export function createAsmeShellsAndHeadsSystem({ sys = "SI" } = {}) {
    const source = sys === "US"
        ? {
            P_des: convertUnitValue(300.0, "psi", "MPa"),
            S_allow: convertUnitValue(20000.0, "psi", "MPa"),
            E_w: 0.85,
            D_i: convertUnitValue(48.0, "in", "mm"),
            c_a: convertUnitValue(0.125, "in", "mm"),
            alpha: 30.0,
            C_fac: 0.33
        }
        : {
            P_des: 2.0, // MPa
            S_allow: 138.0, // MPa
            E_w: 0.85,
            D_i: 1200.0, // mm
            c_a: 3.0, // mm
            alpha: 30.0,
            C_fac: 0.33
        };
    const { P_des, S_allow, E_w, D_i, c_a, alpha, C_fac } = source;
    const r_i = D_i / 2;
    const L_c = D_i;
    const d_c = D_i;
    const SE = S_allow * E_w;
    const t_cyl_h = (P_des * r_i) / (SE - 0.6 * P_des);
    const t_nom = t_cyl_h + c_a;
    const t_cyl_L = (P_des * r_i) / (2 * SE + 0.4 * P_des);
    const t_hemi = (P_des * r_i) / (2 * SE - 0.2 * P_des);
    const t_ellip = (P_des * D_i) / (2 * SE - 0.2 * P_des);
    const t_tori = (0.885 * P_des * L_c) / (SE - 0.1 * P_des);
    const cosAlpha = Math.cos(convertUnitValue(alpha, "°", "rad"));
    const t_cone = (P_des * D_i) / (2 * cosAlpha * (SE - 0.6 * P_des));
    const t_flat = d_c * Math.sqrt((C_fac * P_des) / SE);
    return projectTopicSystem(ASME_SHELLS_AND_HEADS_VARS_DB, {
        P_des, S_allow, E_w, D_i, r_i, c_a, t_nom,
        t_cyl_h, t_cyl_L, t_hemi, t_ellip, t_tori, L_c,
        t_cone, alpha, t_flat, C_fac, d_c
    }, sys, US_UNITS);
}

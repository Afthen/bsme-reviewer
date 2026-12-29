/**
 * Rotating shaft fatigue design ground truth.
 *
 * The SI and US scenarios retain their own source material/load inputs. Both
 * are normalized to SI before the shared fatigue equations are evaluated.
 * The completed state is then projected to the requested display system.
 */
import { SHAFT_FATIGUE_VARS_DB } from "@topics/machine_design/shafting/fatigue_design/schema.js";
import { convertUnitValue } from "@cas/units/index.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
const US_UNITS = Object.freeze({
    D_maj: "in", d: "in", r_f: "in",
    S_ut: "psi", S_y: "psi", S_ep: "psi", S_e: "psi",
    M_a: "lb_f-in", M_m: "lb_f-in", T_a: "lb_f-in", T_m: "lb_f-in",
    sigma_a: "psi", sigma_m: "psi", tau_a: "psi", tau_m: "psi",
    sigma_vm_a: "psi", sigma_vm_m: "psi",
    A_eq: "lb_f-in", B_eq: "lb_f-in", Z_p: "in^3"
});
export function createShaftFatigueSystem({ sys = "SI" } = {}) {
    const K_t = 1.7;
    const K_ts = 1.5;
    const q = 0.80;
    const q_s = 0.85;
    const K_f = 1 + q * (K_t - 1);
    const K_fs = 1 + q_s * (K_ts - 1);
    const k_a = 0.85;
    const k_b = 0.84;
    const k_c = 1.0;
    const k_d_temp = 1.0;
    const k_e_rel = 0.897;
    const n_DG = 2.0;
    // Preserve each system's original scenario values; only normalize units.
    const source = sys === "US"
        ? {
            S_ut: convertUnitValue(100000.0, "psi", "MPa"),
            S_y: convertUnitValue(84000.0, "psi", "MPa"),
            M_a: convertUnitValue(3200.0, "lb_f-in", "N-m"),
            M_m: convertUnitValue(600.0, "lb_f-in", "N-m"),
            T_a: convertUnitValue(800.0, "lb_f-in", "N-m"),
            T_m: convertUnitValue(4000.0, "lb_f-in", "N-m")
        }
        : {
            S_ut: 690.0, // MPa
            S_y: 580.0, // MPa
            M_a: 350.0, // N-m
            M_m: 80.0, // N-m
            T_a: 100.0, // N-m
            T_m: 450.0 // N-m
        };
    const { S_ut, S_y, M_a, M_m, T_a, T_m } = source;
    const S_ep = 0.5 * S_ut;
    const S_e = k_a * k_b * k_c * k_d_temp * k_e_rel * S_ep;
    const A_eq = Math.sqrt(4 * Math.pow(K_f * M_a, 2) + 3 * Math.pow(K_fs * T_a, 2));
    const B_eq = Math.sqrt(4 * Math.pow(K_f * M_m, 2) + 3 * Math.pow(K_fs * T_m, 2));
    const Z_p = convertUnitValue(n_DG * (A_eq / S_e + B_eq / S_ut), "N-m/MPa", "mm^3");
    const d = Math.cbrt((16 * Z_p) / Math.PI);
    const D_maj = 1.35 * d;
    const r_f = 0.08 * d;
    const r_Dd = D_maj / d;
    const r_rd = r_f / d;
    const sigma_a = (32 * K_f * convertUnitValue(M_a, "N-m", "N-mm")) / (Math.PI * Math.pow(d, 3));
    const sigma_m = (32 * K_f * convertUnitValue(M_m, "N-m", "N-mm")) / (Math.PI * Math.pow(d, 3));
    const tau_a = (16 * K_fs * convertUnitValue(T_a, "N-m", "N-mm")) / (Math.PI * Math.pow(d, 3));
    const tau_m = (16 * K_fs * convertUnitValue(T_m, "N-m", "N-mm")) / (Math.PI * Math.pow(d, 3));
    const sigma_vm_a = Math.hypot(sigma_a, Math.sqrt(3) * tau_a);
    const sigma_vm_m = Math.hypot(sigma_m, Math.sqrt(3) * tau_m);
    const n_DS = 1 / (sigma_vm_a / S_e + sigma_vm_m / S_y);
    const n_AE = 1 / Math.hypot(sigma_vm_a / S_e, sigma_vm_m / S_y);
    const aGb = Math.pow(sigma_vm_m / S_ut, 2);
    const bGb = sigma_vm_a / S_e;
    const n_Gb = (-bGb + Math.sqrt(bGb * bGb + 4 * aGb)) / (2 * aGb);
    const n_y = S_y / (sigma_vm_a + sigma_vm_m);
    return projectTopicSystem(SHAFT_FATIGUE_VARS_DB, {
        D_maj, d, r_f, r_Dd, r_rd, K_t, K_ts, q, q_s, K_f, K_fs,
        S_ut, S_y, S_ep, k_a, k_b, k_c, k_d_temp, k_e_rel, S_e,
        M_a, M_m, T_a, T_m, sigma_a, sigma_m, tau_a, tau_m, sigma_vm_a, sigma_vm_m,
        A_eq, B_eq, Z_p, n_DG, n_DS, n_AE, n_Gb, n_y
    }, sys, US_UNITS);
}

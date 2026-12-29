/**
 * Canonical-SI ground-truth generator for static combined shaft strength.
 *
 * The SI and US scenarios keep their independent source values. US inputs are
 * converted once at the boundary; shared physical equations run in canonical
 * SI units and the completed state is projected to the requested display system.
 */
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import { convertUnitValue } from "@cas/units/index.js";
import { SHAFT_STATIC_STRENGTH_VARS_DB } from "@topics/machine_design/shafting/static_combined_strength/schema.js";
const US_UNITS = Object.freeze({
    n_op: "rpm", omega: "rad/s", P: "hp", T: "lb_f-in",
    M_h: "lb_f-in", M_v: "lb_f-in", M: "lb_f-in",
    d: "in", A: "in^2", Z: "in^3", Z_p: "in^3",
    sigma_b: "psi", tau: "psi", S_y: "psi",
    T_e: "lb_f-in", M_e: "lb_f-in", tau_max: "psi",
    S_sy: "psi", n_MSS: "dimless", sigma_vm: "psi",
    n_DE: "dimless", d_o: "in", d_i: "in", k_d: "dimless",
    A_hol: "in^2", eta_wt: "%", F_a: "lb_f",
    sigma_a: "psi", sigma_x: "psi", sigma_comb: "psi",
    n_comb: "dimless"
});
export function createShaftStaticStrengthSystem({ sys = "SI" } = {}) {
    const isUS = sys === "US";
    const source = isUS
        ? {
            M_h: convertUnitValue(2700, "lb_f-in", "N-m"),
            M_v: convertUnitValue(3600, "lb_f-in", "N-m"),
            T: convertUnitValue(5400, "lb_f-in", "N-m"),
            S_y: convertUnitValue(50000, "psi", "MPa"),
            F_a: convertUnitValue(3500, "lb_f", "N")
        }
        : {
            M_h: 300,
            M_v: 400,
            T: 600,
            S_y: 350,
            F_a: 15000
        };
    const n_op = 900;
    const omega = convertUnitValue(n_op, "rpm", "rad/s");
    const n_DE = 2.5;
    const k_d = 0.6;
    const { M_h, M_v, T, S_y, F_a } = source;
    const M = Math.hypot(M_h, M_v);
    const P = convertUnitValue(T * omega, "N-m/s", "kW");
    const Z_p = convertUnitValue((n_DE * Math.sqrt(4 * M ** 2 + 3 * T ** 2)) / S_y, "N-m/MPa", "mm^3");
    const d = Math.cbrt((16 * Z_p) / Math.PI);
    const A = (Math.PI * d ** 2) / 4;
    const Z = (Math.PI * d ** 3) / 32;
    const moment_Nmm = convertUnitValue(M, "N-m", "N-mm");
    const torque_Nmm = convertUnitValue(T, "N-m", "N-mm");
    const sigma_b = moment_Nmm / Z;
    const tau = torque_Nmm / Z_p;
    const T_e = Math.hypot(M, T);
    const M_e = 0.5 * (M + T_e);
    const tau_max = convertUnitValue(T_e, "N-m", "N-mm") / Z_p;
    const S_sy = 0.5 * S_y;
    const n_MSS = S_sy / tau_max;
    const sigma_vm = Math.hypot(sigma_b, Math.sqrt(3) * tau);
    const d_o = d / Math.cbrt(1 - k_d ** 4);
    const d_i = k_d * d_o;
    const A_hol = (Math.PI * (d_o ** 2 - d_i ** 2)) / 4;
    const eta_wt = ((A - A_hol) / A) * 100;
    const sigma_a = F_a / A;
    const sigma_x = sigma_a + sigma_b;
    const sigma_comb = Math.hypot(sigma_x, Math.sqrt(3) * tau);
    const n_comb = S_y / sigma_comb;
    const values = {
        n_op, omega, P, T, M_h, M_v, M,
        d, A, Z, Z_p, sigma_b, tau, S_y,
        T_e, M_e, tau_max, S_sy, n_MSS, sigma_vm, n_DE,
        d_o, d_i, k_d, A_hol, eta_wt,
        F_a, sigma_a, sigma_x, sigma_comb, n_comb
    };
    return projectTopicSystem(SHAFT_STATIC_STRENGTH_VARS_DB, values, sys, US_UNITS);
}

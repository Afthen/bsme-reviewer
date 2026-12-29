/**
 * Overhung shaft ground truth covering strength, rigidity, and lateral dynamics.
 *
 * Each system keeps its original scenario inputs. US values are normalized to
 * SI before evaluating the shared beam, stress, and critical-speed equations.
 */
import { SHAFT_OVERHUNG_VARS_DB } from "@topics/machine_design/shafting/overhung_design/schema.js";
import { convertUnitValue } from "@cas/units/index.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
const US_UNITS = Object.freeze({
    g: "ft/s^2", m: "lb_m", W: "lb_f",
    L: "in", a: "in", L_tot: "in",
    R_A: "lb_f", R_B: "lb_f", M_B: "lb_f-in",
    d: "in", I: "in^4", Z: "in^3", Z_p: "in^3",
    E: "ksi", S_y: "psi", n_op: "rpm", omega: "rad/s",
    P: "hp", T: "lb_f-in", sigma_b: "psi", tau: "psi",
    sigma_vm: "psi", n_DE: "dimless",
    delta_tip: "in", theta_B: "rad", theta_tip: "rad",
    delta_allow: "in", theta_allow: "rad",
    n_delta: "dimless", n_theta: "dimless",
    f_cr: "Hz", omega_cr: "rad/s", n_cr: "rpm", r_cr: "dimless"
});
export function createShaftOverhungSystem({ sys = "SI" } = {}) {
    const source = sys === "US"
        ? {
            g: convertUnitValue(32.2, "ft/s^2", "m/s^2"),
            m: convertUnitValue(260.0, "lb_m", "kg"),
            L: convertUnitValue(20.0, "in", "mm"),
            a: convertUnitValue(10.0, "in", "mm"),
            d: convertUnitValue(1.50, "in", "mm"),
            E: convertUnitValue(29000.0, "ksi", "GPa"),
            S_y: convertUnitValue(52000.0, "psi", "MPa"),
            T: convertUnitValue(3500.0, "lb_f-in", "N-m"),
            delta_allow: convertUnitValue(0.006, "in", "mm")
        }
        : {
            g: 9.81, // m/s^2
            m: 120.0, // kg
            L: 500.0, // mm
            a: 250.0, // mm
            d: 38.0, // mm
            E: 200.0, // GPa
            S_y: 360.0, // MPa
            T: 400.0, // N-m
            delta_allow: 0.15 // mm
        };
    const { g, m, L, a, d, E, S_y, T, delta_allow } = source;
    const n_op = 1200.0; // rpm
    const omega = convertUnitValue(n_op, "rpm", "rad/s");
    const theta_allow = 0.001; // rad
    const W = m * g;
    const L_tot = L + a;
    const R_A = (W * a) / L;
    const R_B = (W * L_tot) / L;
    const M_B = convertUnitValue(W * a, "N*mm", "N-m");
    const I = (Math.PI * Math.pow(d, 4)) / 64;
    const Z = (Math.PI * Math.pow(d, 3)) / 32;
    const Z_p = (Math.PI * Math.pow(d, 3)) / 16;
    const E_MPa = convertUnitValue(E, "GPa", "MPa");
    const P = convertUnitValue(T * omega, "N-m/s", "kW");
    const sigma_b = convertUnitValue(M_B, "N-m", "N-mm") / Z;
    const tau = convertUnitValue(T, "N-m", "N-mm") / Z_p;
    const sigma_vm = Math.hypot(sigma_b, Math.sqrt(3) * tau);
    const n_DE = S_y / sigma_vm;
    const delta_tip = (W * a * a * L_tot) / (3 * E_MPa * I);
    const theta_B = (W * a * L) / (3 * E_MPa * I);
    const theta_tip = (W * a * (2 * L + 3 * a)) / (6 * E_MPa * I);
    const n_delta = delta_allow / delta_tip;
    const n_theta = theta_allow / theta_B;
    const omega_cr = Math.sqrt(convertUnitValue(g, "m/s^2", "mm/s^2") / delta_tip);
    const f_cr = convertUnitValue(omega_cr, "rad/s", "Hz");
    const n_cr = convertUnitValue(omega_cr, "rad/s", "rpm");
    const r_cr = n_op / n_cr;
    return projectTopicSystem(SHAFT_OVERHUNG_VARS_DB, {
        g, m, W, L, a, L_tot, R_A, R_B, M_B,
        d, I, Z, Z_p, E, S_y, n_op, omega, P, T,
        sigma_b, tau, sigma_vm, n_DE,
        delta_tip, theta_B, theta_tip, delta_allow, theta_allow,
        n_delta, n_theta, f_cr, omega_cr, n_cr, r_cr
    }, sys, US_UNITS);
}

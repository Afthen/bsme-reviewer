/**
 * Canonical-SI ground-truth generator for lateral shaft rigidity and strength.
 *
 * Each requested system retains its own source scenario. US inputs are
 * normalized at the boundary; all physical calculations then run in the
 * schema's canonical SI units before the completed state is projected.
 */
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import { convertUnitValue } from "@cas/units/index.js";
import { SHAFT_RIGIDITY_DEFLECTION_VARS_DB } from "@topics/machine_design/shafting/rigidity_deflection/schema.js";
const US_UNITS = Object.freeze({
    L: "in", a: "in", b: "in",
    F_v: "lb_f", F_h: "lb_f", F: "lb_f",
    d: "in", E: "ksi", I: "in^4", Z: "in^3",
    delta_v: "in", delta_h: "in", delta: "in",
    theta_A: "rad", theta_B: "rad", U_b: "in-lb_f",
    M: "lb_f-in", sigma_b: "psi", sigma_allow: "psi",
    Z_str: "in^3", d_str: "in", delta_allow: "in",
    I_rig: "in^4", d_rig: "in", theta_allow: "rad",
    I_slope: "in^4", n_delta: "dimless", n_theta: "dimless",
    n_str: "dimless"
});
export function createShaftRigidityDeflectionSystem({ sys = "SI" } = {}) {
    const isUS = sys === "US";
    const source = isUS
        ? {
            L: convertUnitValue(24, "in", "mm"),
            a: convertUnitValue(14.4, "in", "mm"),
            b: convertUnitValue(9.6, "in", "mm"),
            F_v: convertUnitValue(900, "lb_f", "N"),
            F_h: convertUnitValue(340, "lb_f", "N"),
            d: convertUnitValue(2.25, "in", "mm"),
            E: convertUnitValue(29000, "ksi", "GPa"),
            sigma_allow: convertUnitValue(18000, "psi", "MPa"),
            delta_allow: convertUnitValue(0.010, "in", "mm")
        }
        : {
            L: 600,
            a: 360,
            b: 240,
            F_v: 4000,
            F_h: 1500,
            d: 58,
            E: 200,
            sigma_allow: 120,
            delta_allow: 0.25
        };
    const { L, a, b, F_v, F_h, d, E, sigma_allow, delta_allow } = source;
    const F = Math.hypot(F_v, F_h);
    const E_MPa = convertUnitValue(E, "GPa", "MPa");
    const I = (Math.PI * d ** 4) / 64;
    const Z = (Math.PI * d ** 3) / 32;
    const delta_v = (F_v * a ** 2 * b ** 2) / (3 * E_MPa * I * L);
    const delta_h = (F_h * a ** 2 * b ** 2) / (3 * E_MPa * I * L);
    const delta = Math.hypot(delta_v, delta_h);
    const theta_allow = 0.001;
    const theta_A = (F * a * b * (L + b)) / (6 * E_MPa * I * L);
    const theta_B = (F * a * b * (L + a)) / (6 * E_MPa * I * L);
    const U_b = convertUnitValue(0.5 * F * delta, "N*mm", "J");
    const moment_Nmm = (F * a * b) / L;
    const M = convertUnitValue(moment_Nmm, "N*mm", "N-m");
    const sigma_b = moment_Nmm / Z;
    const Z_str = moment_Nmm / sigma_allow;
    const d_str = Math.cbrt((32 * Z_str) / Math.PI);
    const I_rig = (F * a ** 2 * b ** 2) / (3 * E_MPa * L * delta_allow);
    const d_rig = (64 * I_rig / Math.PI) ** 0.25;
    const I_slope = (F * a * b * (L + a)) / (6 * E_MPa * L * theta_allow);
    const values = {
        L, a, b, F_v, F_h, F, d, E, I, Z,
        delta_v, delta_h, delta, theta_A, theta_B, U_b,
        M, sigma_b, sigma_allow, Z_str, d_str,
        delta_allow, I_rig, d_rig, theta_allow, I_slope,
        n_delta: delta_allow / delta,
        n_theta: theta_allow / theta_B,
        n_str: sigma_allow / sigma_b
    };
    return projectTopicSystem(SHAFT_RIGIDITY_DEFLECTION_VARS_DB, values, sys, US_UNITS);
}

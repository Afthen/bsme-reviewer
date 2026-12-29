/**
 * src/topics/machine_design/shafting/critical_speed/system.js
 * Ground-truth generator for Two-Rotor Lateral Critical Speed & Jeffcott Unbalance Whirl.
 */
import { SHAFT_CRITICAL_SPEED_VARS_DB } from "@topics/machine_design/shafting/critical_speed/schema.js";
import { convertUnitValue } from "@cas/units/index.js";
export function createShaftCriticalSpeedSystem({ sys = "SI" } = {}) {
    const isUS = sys === "US";
    let g, m_1, m_2, W_1, delta_1, delta_2, delta_11, delta_22, k_1;
    let omega_1, omega_2, omega_D, omega_R, f_1, f_2, f_D, f_R, n_D, n_op, omega, f_op, r_cr, r_1;
    let e_unb, F_u, y_w, F_dyn, _u;
    n_op = 1200.0; // rpm
    omega = convertUnitValue(n_op, "rpm", "rad/s");
    f_op = convertUnitValue(n_op, "rpm", "Hz");
    if (isUS) {
        g = 32.2; // ft/s^2
        const g_in = convertUnitValue(g, "ft/s^2", "in/s^2");
        m_1 = 75.0; // lb_m
        m_2 = 55.0; // lb_m
        W_1 = convertUnitValue(m_1 * g, "lb_m*ft/s^2", "lb_f");
        delta_1 = 0.0085; // in, combined static sag under both rotor weights
        delta_2 = 0.0055; // in, combined static sag under both rotor weights
        delta_11 = convertUnitValue(0.15, "mm", "in"); // synthetic isolated self-sag
        delta_22 = convertUnitValue(0.10, "mm", "in"); // synthetic isolated self-sag
        k_1 = W_1 / delta_1; // lb_f/in
        omega_1 = Math.sqrt(g_in / delta_11);
        omega_2 = Math.sqrt(g_in / delta_22);
        omega_D = 1 / Math.hypot(1 / omega_1, 1 / omega_2);
        omega_R = Math.sqrt((g_in * (m_1 * delta_1 + m_2 * delta_2)) /
            (m_1 * delta_1 * delta_1 + m_2 * delta_2 * delta_2));
        f_1 = convertUnitValue(omega_1, "rad/s", "Hz");
        f_2 = convertUnitValue(omega_2, "rad/s", "Hz");
        f_D = convertUnitValue(omega_D, "rad/s", "Hz");
        f_R = convertUnitValue(omega_R, "rad/s", "Hz");
        n_D = convertUnitValue(omega_D, "rad/s", "rpm");
        r_cr = n_op / n_D;
        r_1 = f_op / f_1;
        e_unb = 0.0025; // in
        F_u = convertUnitValue(m_1 * e_unb * omega * omega, "lb_m*in/s^2", "lb_f");
        y_w = (e_unb * r_1 * r_1) / (1 - r_1 * r_1); // in
        F_dyn = k_1 * y_w; // lb_f
        _u = {
            g: "ft/s^2", m_1: "lb_m", m_2: "lb_m", W_1: "lb_f",
            delta_1: "in", delta_2: "in", delta_11: "in", delta_22: "in", k_1: "lb_f/in",
            omega_1: "rad/s", omega_2: "rad/s", omega_D: "rad/s", omega_R: "rad/s",
            f_1: "Hz", f_2: "Hz", f_D: "Hz", f_R: "Hz",
            n_D: "rpm", n_op: "rpm", omega: "rad/s", f_op: "Hz",
            r_cr: "dimless", r_1: "dimless", e_unb: "in", F_u: "lb_f", y_w: "in", F_dyn: "lb_f"
        };
    }
    else {
        g = 9.81; // m/s^2
        m_1 = 35.0; // kg
        m_2 = 25.0; // kg
        W_1 = m_1 * g; // N
        delta_1 = 0.22; // mm, combined static sag under both rotor weights
        delta_2 = 0.14; // mm, combined static sag under both rotor weights
        delta_11 = 0.15; // mm, synthetic isolated self-sag
        delta_22 = 0.10; // mm, synthetic isolated self-sag
        k_1 = W_1 / delta_1; // N/mm
        const d1_m = convertUnitValue(delta_1, "mm", "m");
        const d2_m = convertUnitValue(delta_2, "mm", "m");
        const d11_m = convertUnitValue(delta_11, "mm", "m");
        const d22_m = convertUnitValue(delta_22, "mm", "m");
        omega_1 = Math.sqrt(g / d11_m);
        omega_2 = Math.sqrt(g / d22_m);
        omega_D = 1 / Math.hypot(1 / omega_1, 1 / omega_2);
        omega_R = Math.sqrt((g * (m_1 * d1_m + m_2 * d2_m)) /
            (m_1 * d1_m * d1_m + m_2 * d2_m * d2_m));
        f_1 = convertUnitValue(omega_1, "rad/s", "Hz");
        f_2 = convertUnitValue(omega_2, "rad/s", "Hz");
        f_D = convertUnitValue(omega_D, "rad/s", "Hz");
        f_R = convertUnitValue(omega_R, "rad/s", "Hz");
        n_D = convertUnitValue(omega_D, "rad/s", "rpm");
        r_cr = n_op / n_D;
        r_1 = f_op / f_1;
        e_unb = 0.06; // mm (60 um)
        F_u = convertUnitValue(m_1 * e_unb * omega * omega, "kg*mm/s^2", "N");
        y_w = (e_unb * r_1 * r_1) / (1 - r_1 * r_1); // mm
        F_dyn = k_1 * y_w; // N
        _u = {
            g: "m/s^2", m_1: "kg", m_2: "kg", W_1: "N",
            delta_1: "mm", delta_2: "mm", delta_11: "mm", delta_22: "mm", k_1: "N/mm",
            omega_1: "rad/s", omega_2: "rad/s", omega_D: "rad/s", omega_R: "rad/s",
            f_1: "Hz", f_2: "Hz", f_D: "Hz", f_R: "Hz",
            n_D: "rpm", n_op: "rpm", omega: "rad/s", f_op: "Hz",
            r_cr: "dimless", r_1: "dimless", e_unb: "mm", F_u: "N", y_w: "mm", F_dyn: "N"
        };
    }
    const _names = {};
    for (const [k, meta] of Object.entries(SHAFT_CRITICAL_SPEED_VARS_DB)) {
        _names[k] = meta.nameAliases?.[0] || meta.name;
    }
    return {
        sys,
        g, m_1, m_2, W_1, delta_1, delta_2, delta_11, delta_22, k_1,
        omega_1, omega_2, omega_D, omega_R, f_1, f_2, f_D, f_R, n_D, n_op, omega, f_op,
        r_cr, r_1, e_unb, F_u, y_w, F_dyn,
        _names, _u
    };
}

/**
 * Two-rotor stepped-shaft torsional vibration ground truth.
 *
 * Each SI/US scenario retains its own rotor, material, and shaft inputs. US
 * inputs are normalized to SI before the common inertia, stiffness, and
 * natural-frequency equations are evaluated. L_n1/L_n2 are equivalent-shaft
 * nodal coordinates; they are not physical distances along the stepped shaft.
 */
import { SHAFT_TORSIONAL_VIB_VARS_DB } from "@topics/machine_design/shafting/torsional_vibration/schema.js";
import { convertUnitValue } from "@cas/units/index.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
const US_UNITS = Object.freeze({
    m_1: "lb_m", m_2: "lb_m", R_1: "ft", R_2: "ft",
    I_m1: "lb_m*ft^2", I_m2: "lb_m*ft^2", I_eq: "lb_m*ft^2",
    G: "ksi", d_1: "in", d_2: "in",
    L_1: "in", L_2: "in", L_tot: "in",
    J_1: "in^4", J_2: "in^4", L_eq: "in",
    k_t1: "lb_f-in/rad", k_t2: "lb_f-in/rad", k_teq: "lb_f-in/rad",
    f_nt: "Hz", omega_nt: "rad/s", n_ct: "rpm",
    L_n1: "in", L_n2: "in", theta_osc: "rad",
    T_osc: "lb_f-in", tau_osc: "psi"
});
export function createShaftTorsionalVibSystem({ sys = "SI" } = {}) {
    const source = sys === "US"
        ? {
            m_1: convertUnitValue(130.0, "lb_m", "kg"),
            m_2: convertUnitValue(90.0, "lb_m", "kg"),
            R_1: convertUnitValue(0.85, "ft", "m"),
            R_2: convertUnitValue(0.65, "ft", "m"),
            G: convertUnitValue(11500.0, "ksi", "GPa"),
            d_1: convertUnitValue(1.6, "in", "mm"),
            d_2: convertUnitValue(2.2, "in", "mm"),
            L_1: convertUnitValue(24.0, "in", "mm"),
            L_2: convertUnitValue(20.0, "in", "mm")
        }
        : {
            m_1: 60.0, // kg
            m_2: 40.0, // kg
            R_1: 0.25, // m
            R_2: 0.20, // m
            G: 80.0, // GPa
            d_1: 40.0, // mm
            d_2: 55.0, // mm
            L_1: 600.0, // mm
            L_2: 500.0 // mm
        };
    const { m_1, m_2, R_1, R_2, G, d_1, d_2, L_1, L_2 } = source;
    const theta_osc = 0.008; // rad
    const I_m1 = 0.5 * m_1 * R_1 * R_1;
    const I_m2 = 0.5 * m_2 * R_2 * R_2;
    const I_eq = 1 / (1 / I_m1 + 1 / I_m2);
    const L_tot = L_1 + L_2;
    const J_1 = (Math.PI * Math.pow(d_1, 4)) / 32;
    const J_2 = (Math.PI * Math.pow(d_2, 4)) / 32;
    const L_eq = L_1 + L_2 * (J_1 / J_2);
    const G_MPa = convertUnitValue(G, "GPa", "MPa");
    const k_t1 = convertUnitValue((G_MPa * J_1) / L_1, "N*mm/rad", "N-m/rad");
    const k_t2 = convertUnitValue((G_MPa * J_2) / L_2, "N*mm/rad", "N-m/rad");
    const k_teq = 1 / (1 / k_t1 + 1 / k_t2);
    const omega_nt = Math.sqrt(k_teq / I_eq);
    const f_nt = convertUnitValue(omega_nt, "rad/s", "Hz");
    const n_ct = convertUnitValue(omega_nt, "rad/s", "rpm");
    const L_n1 = (L_eq * I_m2) / (I_m1 + I_m2);
    const L_n2 = L_eq - L_n1;
    const T_osc = k_teq * theta_osc;
    const tau_osc = (16 * convertUnitValue(T_osc, "N-m", "N-mm")) / (Math.PI * Math.pow(d_1, 3));
    return projectTopicSystem(SHAFT_TORSIONAL_VIB_VARS_DB, {
        m_1, m_2, R_1, R_2, I_m1, I_m2, I_eq,
        G, d_1, d_2, L_1, L_2, L_tot, J_1, J_2, L_eq,
        k_t1, k_t2, k_teq, f_nt, omega_nt, n_ct,
        L_n1, L_n2, theta_osc, T_osc, tau_osc
    }, sys, US_UNITS);
}

/**
 * Independent square-thread power-screw ground truth.
 * Collar friction is omitted to match the relation model.
 */
import { SQUARE_POWER_SCREW_VARS_DB } from "@topics/machine_design/threaded_members/power_screws/square_thread_design/schema.js";
import { convertUnitValue } from "@cas/units/index.js";
export function createSquarePowerScrewSystem({ sys = "SI" } = {}) {
    const isUS = sys === "US";
    // Representative board-style cases are specified directly in each unit system.
    const W = isUS ? 4500 : 20000; // lb_f or N
    const d_o = isUS ? 2.0 : 50; // in or mm
    const p = isUS ? 0.3125 : 8; // in or mm
    const n_starts = 2;
    const theta_cycle = convertUnitValue(1, "rev", "rad");
    const d_m = d_o - p / 2;
    const lead = n_starts * p;
    const lambda = convertUnitValue(Math.atan(lead / (Math.PI * d_m)), "rad", "°");
    const mu = 0.15; // assumed thread-friction input for this example, not a universal material constant
    const phi_f = convertUnitValue(Math.atan(mu), "rad", "°");
    const alpha_raise = lambda + phi_f;
    const alpha_lower = phi_f - lambda;
    const alpha_raise_rad = convertUnitValue(alpha_raise, "°", "rad");
    const alpha_lower_rad = convertUnitValue(alpha_lower, "°", "rad");
    const meanDiameter_m = isUS ? d_m : convertUnitValue(d_m, "mm", "m");
    const lead_m = isUS ? lead : convertUnitValue(lead, "mm", "m");
    const T_raise = W * meanDiameter_m / 2 * Math.tan(alpha_raise_rad);
    const T_lower = W * meanDiameter_m / 2 * Math.tan(alpha_lower_rad);
    const eta = W * lead_m / (T_raise * theta_cycle);
    const m_lock = mu - Math.tan(convertUnitValue(lambda, "°", "rad"));
    const _u = isUS ? {
        W: "lb_f", d_o: "in", d_m: "in", p: "in", n_starts: "dimless",
        lead: "in", theta_cycle: "rad", lambda: "°", mu: "dimless", phi_f: "°",
        alpha_raise: "°", alpha_lower: "°", T_raise: "lb-in",
        T_lower: "lb-in", eta: "dimless", m_lock: "dimless"
    } : {
        W: "N", d_o: "mm", d_m: "mm", p: "mm", n_starts: "dimless",
        lead: "mm", theta_cycle: "rad", lambda: "°", mu: "dimless", phi_f: "°",
        alpha_raise: "°", alpha_lower: "°", T_raise: "N-m",
        T_lower: "N-m", eta: "dimless", m_lock: "dimless"
    };
    const values = {
        W, d_o, d_m, p, n_starts, lead, theta_cycle, lambda, mu, phi_f,
        alpha_raise, alpha_lower, T_raise, T_lower, eta, m_lock
    };
    const _names = Object.fromEntries(Object.entries(SQUARE_POWER_SCREW_VARS_DB)
        .map(([key, meta]) => [key, meta.nameAliases?.[0] || meta.name]));
    return { sys, ...values, _u, _names };
}

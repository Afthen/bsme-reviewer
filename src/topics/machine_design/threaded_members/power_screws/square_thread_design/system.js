/**
 * Independent square-thread power-screw ground truth.
 * Collar friction is omitted to match the relation model.
 */
import { SQUARE_POWER_SCREW_VARS_DB } from "./schema.js";

export function createSquarePowerScrewSystem({ sys = "SI" } = {}) {
  const isUS = sys === "US";
  // Representative board-style cases are specified directly in each unit system.
  const W = isUS ? 4500 : 20000; // lb_f or N
  const d_o = isUS ? 2.0 : 50; // in or mm
  const p = isUS ? 0.3125 : 8; // in or mm
  const n_starts = 2;
  const d_m = d_o - p / 2;
  const lead = n_starts * p;
  const lambda = Math.atan(lead / (Math.PI * d_m)) * 180 / Math.PI;
  const mu = 0.15; // assumed thread-friction input for this example, not a universal material constant
  const phi_f = Math.atan(mu) * 180 / Math.PI;
  const alpha_raise = lambda + phi_f;
  const alpha_lower = phi_f - lambda;
  const T_raise = isUS
    ? W * d_m / 2 * Math.tan(alpha_raise * Math.PI / 180)
    : W * (d_m / 1000) / 2 * Math.tan(alpha_raise * Math.PI / 180);
  const T_lower = isUS
    ? W * d_m / 2 * Math.tan(alpha_lower * Math.PI / 180)
    : W * (d_m / 1000) / 2 * Math.tan(alpha_lower * Math.PI / 180);
  const eta = isUS
    ? W * lead / (2 * Math.PI * T_raise)
    : W * (lead / 1000) / (2 * Math.PI * T_raise);
  const m_lock = mu - Math.tan(lambda * Math.PI / 180);

  const _u = isUS ? {
    W: "lb_f", d_o: "in", d_m: "in", p: "in", n_starts: "dimless",
    lead: "in", lambda: "°", mu: "dimless", phi_f: "°",
    alpha_raise: "°", alpha_lower: "°", T_raise: "lb-in",
    T_lower: "lb-in", eta: "dimless", m_lock: "dimless"
  } : {
    W: "N", d_o: "mm", d_m: "mm", p: "mm", n_starts: "dimless",
    lead: "mm", lambda: "°", mu: "dimless", phi_f: "°",
    alpha_raise: "°", alpha_lower: "°", T_raise: "N-m",
    T_lower: "N-m", eta: "dimless", m_lock: "dimless"
  };
  const values = {
    W, d_o, d_m, p, n_starts, lead, lambda, mu, phi_f,
    alpha_raise, alpha_lower, T_raise, T_lower, eta, m_lock
  };
  const _names = Object.fromEntries(Object.entries(SQUARE_POWER_SCREW_VARS_DB)
    .map(([key, meta]) => [key, meta.nameAliases?.[0] || meta.name]));
  return { sys, ...values, _u, _names };
}

/**
 * src/topics/machine_design/shafting/power_and_loads/system.js
 * Ground-truth generator for a simply supported rotating shaft carrying a helical gear (at a_1)
 * and a belt pulley (at a_2 > a_1), with orthogonal W_t (vertical) and (W_r, F_b) (horizontal).
 */

import { SHAFT_POWER_LOADS_VARS_DB } from "@topics/machine_design/shafting/power_and_loads/schema.js";
import { convertUnitValue } from "@cas/units/index.js";

export interface ShaftPowerLoadsSystemOptions {
  readonly sys?: "SI" | "US";
}

export function createShaftPowerLoadsSystem({ sys = "SI" }: ShaftPowerLoadsSystemOptions = {}) {
  if (sys !== "SI" && sys !== "US") throw new RangeError("Shaft power-and-loads system must use SI or US units.");
  const isUS = sys === "US";

  let P_in: number, eta_m: number, P_out: number, P_loss: number, K_s: number, P_des: number, n_op: number, omega: number, T: number;
  let D_g: number, phi_g: number, psi_g: number, W_t: number, W_r: number, F_ax: number;
  let D_p: number, F_1: number, F_2: number, k_b_tens: number, F_b: number;
  let L: number, a_1: number, b_1: number, a_2: number, b_2: number;
  let R_Av: number, R_Bv: number, R_Ah: number, R_Bh: number, R_A: number, R_B: number;
  let M_v1: number, M_h1: number, M_1: number, M_v2: number, M_h2: number, M_2: number, _u: Record<string, string>;

  eta_m = 94.0; // %
  K_s = 1.25;
  phi_g = 20.0; // °
  psi_g = 15.0; // °
  k_b_tens = 2.5;
  n_op = 600.0; // rpm
  omega = convertUnitValue(n_op, "rpm", "rad/s"); // rad/s

  const tanPhi = Math.tan(convertUnitValue(phi_g, "°", "rad"));
  const tanPsi = Math.tan(convertUnitValue(psi_g, "°", "rad"));

  if (isUS) {
    P_in = 25.0; // hp
    P_out = (eta_m / 100) * P_in;
    P_loss = P_in - P_out;
    P_des = K_s * P_in; // 31.25 hp
    T = convertUnitValue(P_des, "hp", "lb_f-in/s") / omega; // lb_f-in

    D_g = 8.0; // in
    W_t = (2 * T) / D_g; // lb_f
    W_r = W_t * tanPhi;
    F_ax = W_t * tanPsi;

    D_p = 12.0; // in
    F_2 = ((2 * T) / D_p) / (k_b_tens - 1);
    F_1 = k_b_tens * F_2;
    F_b = F_1 + F_2;

    L = 40.0; // in
    a_1 = 10.0;
    b_1 = L - a_1; // 30.0 in
    a_2 = 28.0;
    b_2 = L - a_2; // 12.0 in

    R_Av = (W_t * b_1) / L;
    R_Bv = (W_t * a_1) / L;
    R_Ah = (W_r * b_1 + F_b * b_2) / L;
    R_Bh = (W_r * a_1 + F_b * a_2) / L;
    R_A = Math.hypot(R_Av, R_Ah);
    R_B = Math.hypot(R_Bv, R_Bh);

    M_v1 = R_Av * a_1;
    M_h1 = R_Ah * a_1;
    M_1 = Math.hypot(M_v1, M_h1);
    M_v2 = R_Bv * b_2;
    M_h2 = R_Bh * b_2;
    M_2 = Math.hypot(M_v2, M_h2);

    _u = {
      P_in: "hp", eta_m: "%", P_out: "hp", P_loss: "hp", K_s: "dimless", P_des: "hp",
      n_op: "rpm", omega: "rad/s", T: "lb_f-in",
      D_g: "in", phi_g: "°", psi_g: "°", W_t: "lb_f", W_r: "lb_f", F_ax: "lb_f",
      D_p: "in", F_1: "lb_f", F_2: "lb_f", k_b_tens: "dimless", F_b: "lb_f",
      L: "in", a_1: "in", b_1: "in", a_2: "in", b_2: "in",
      R_Av: "lb_f", R_Bv: "lb_f", R_Ah: "lb_f", R_Bh: "lb_f", R_A: "lb_f", R_B: "lb_f",
      M_v1: "lb_f-in", M_h1: "lb_f-in", M_1: "lb_f-in",
      M_v2: "lb_f-in", M_h2: "lb_f-in", M_2: "lb_f-in"
    };
  } else {
    P_in = 20.0; // kW
    P_out = (eta_m / 100) * P_in; // 18.8 kW
    P_loss = P_in - P_out; // 1.2 kW
    P_des = K_s * P_in; // 25.0 kW
    T = convertUnitValue(P_des, "kW", "W") / omega; // N-m

    D_g = 200.0; // mm
    W_t = (2 * T) / convertUnitValue(D_g, "mm", "m"); // N
    W_r = W_t * tanPhi;
    F_ax = W_t * tanPsi;

    D_p = 300.0; // mm
    F_2 = ((2 * T) / convertUnitValue(D_p, "mm", "m")) / (k_b_tens - 1);
    F_1 = k_b_tens * F_2;
    F_b = F_1 + F_2;

    L = 1000.0; // mm
    a_1 = 250.0;
    b_1 = L - a_1; // 750.0 mm
    a_2 = 700.0;
    b_2 = L - a_2; // 300.0 mm

    R_Av = (W_t * b_1) / L;
    R_Bv = (W_t * a_1) / L;
    R_Ah = (W_r * b_1 + F_b * b_2) / L;
    R_Bh = (W_r * a_1 + F_b * a_2) / L;
    R_A = Math.hypot(R_Av, R_Ah);
    R_B = Math.hypot(R_Bv, R_Bh);

    M_v1 = convertUnitValue(R_Av * a_1, "N*mm", "N-m"); // N-m
    M_h1 = convertUnitValue(R_Ah * a_1, "N*mm", "N-m");
    M_1 = Math.hypot(M_v1, M_h1);
    M_v2 = convertUnitValue(R_Bv * b_2, "N*mm", "N-m");
    M_h2 = convertUnitValue(R_Bh * b_2, "N*mm", "N-m");
    M_2 = Math.hypot(M_v2, M_h2);

    _u = {
      P_in: "kW", eta_m: "%", P_out: "kW", P_loss: "kW", K_s: "dimless", P_des: "kW",
      n_op: "rpm", omega: "rad/s", T: "N-m",
      D_g: "mm", phi_g: "°", psi_g: "°", W_t: "N", W_r: "N", F_ax: "N",
      D_p: "mm", F_1: "N", F_2: "N", k_b_tens: "dimless", F_b: "N",
      L: "mm", a_1: "mm", b_1: "mm", a_2: "mm", b_2: "mm",
      R_Av: "N", R_Bv: "N", R_Ah: "N", R_Bh: "N", R_A: "N", R_B: "N",
      M_v1: "N-m", M_h1: "N-m", M_1: "N-m",
      M_v2: "N-m", M_h2: "N-m", M_2: "N-m"
    };
  }

  const _names: Record<string, string> = {};
  for (const [k, meta] of Object.entries(SHAFT_POWER_LOADS_VARS_DB)) {
    _names[k] = meta.nameAliases?.[0] || meta.name;
  }

  return {
    sys,
    P_in, eta_m, P_out, P_loss, K_s, P_des, n_op, omega, T,
    D_g, phi_g, psi_g, W_t, W_r, F_ax,
    D_p, F_1, F_2, k_b_tens, F_b,
    L, a_1, b_1, a_2, b_2,
    R_Av, R_Bv, R_Ah, R_Bh, R_A, R_B,
    M_v1, M_h1, M_1, M_v2, M_h2, M_2,
    _names, _u
  };
}

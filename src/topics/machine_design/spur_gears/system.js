/**
 * src/topics/machine_design/spur_gears/system.js
 * Clean ground truth spur gear system generator (SI and US Imperial).
 * Evaluates pure physical relations natively without hardcoded conversion factors.
 */
import { GEAR_VARS_DB } from "@topics/machine_design/spur_gears/schema.js";
import { convertUnitValue } from "@cas/units/index.js";
import { SPUR_GEAR_SYNTHETIC_ASSUMPTIONS } from "@topics/machine_design/common/gear_design_assumptions.js";
import { lookupLewisFormFactor, minimumFullDepthPinionTeeth } from "@topics/machine_design/common/gear_form_factors.js";
function choose(values, rng) {
    const sample = rng();
    if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
        throw new RangeError("Gear-system RNG must return a finite value in [0, 1).");
    }
    const value = values[Math.floor(sample * values.length)];
    if (value === undefined)
        throw new RangeError("Cannot select from an empty gear-system domain.");
    return value;
}
export function createGroundTruthSystem({ sys = null, rng = Math.random } = {}) {
    const selectedSys = sys || (rng() < 0.5 ? "SI" : "US");
    const isSI = selectedSys === "SI";
    const currentSys = selectedSys;
    const { S_n_MPa, k_f, K_w_MPa } = SPUR_GEAR_SYNTHETIC_ASSUMPTIONS;
    const S_n = isSI ? S_n_MPa : convertUnitValue(S_n_MPa, "MPa", "psi");
    const K_w = isSI ? K_w_MPa : convertUnitValue(K_w_MPa, "MPa", "psi");
    const phi = rng() < 0.5 ? 20 : 14.5;
    const kc = phi === 14.5 ? 0.157 : 0.25;
    const eligiblePinionTeeth = [16, 18, 20, 24, 25, 28, 30, 32].filter(teeth => teeth >= minimumFullDepthPinionTeeth(convertUnitValue(phi, "°", "rad")));
    const T_1 = choose(eligiblePinionTeeth, rng);
    const VR_target = choose([2, 2.5, 3, 4], rng);
    const T_2 = Math.round(T_1 * VR_target);
    const VR = T_2 / T_1;
    const Y = lookupLewisFormFactor(phi, T_1);
    const y_form = Y / Math.PI;
    const _names = {};
    for (const [k, meta] of Object.entries(GEAR_VARS_DB)) {
        _names[k] = meta.aliases?.[0] ?? meta.name ?? k;
    }
    let S = {};
    if (isSI) {
        const m = choose([2, 2.5, 3, 4, 5, 6, 8], rng);
        const P_d = convertUnitValue(1 / m, "teeth/mm", "teeth/in");
        const n_1 = choose([600, 900, 1150, 1200, 1750, 1800], rng);
        const n_2 = n_1 / VR;
        const D_P1 = T_1 * m;
        const D_P2 = T_2 * m;
        const C = (m * (T_1 + T_2)) / 2;
        const P_c = Math.PI * m;
        const a = 1.0 * m;
        const c = kc * m;
        const d = a + c;
        const h = a + d;
        const h_k = 2 * a;
        const D_o = D_P1 + 2 * a;
        const D_r = D_P1 - 2 * d;
        const phiRad = convertUnitValue(phi, "°", "rad");
        const D_b = D_P1 * Math.cos(phiRad);
        const t = P_c / 2;
        const B = convertUnitValue(0.035 / P_d, "in", "mm");
        const S_space = t + B;
        const p_b = P_c * Math.cos(phiRad);
        const b = 10 * m;
        const omega_1 = convertUnitValue(n_1, "rpm", "rad/s");
        const radius_m = convertUnitValue(D_P1 / 2, "mm", "m");
        const V_m = radius_m * omega_1;
        const P = choose([5, 10, 15, 20, 25, 30, 45, 55], rng);
        const W_t = convertUnitValue(P, "kW", "W") / V_m;
        const M_t = W_t * radius_m;
        const W_r = W_t * Math.tan(phiRad);
        const W = W_t / Math.cos(phiRad);
        const s = W_t / (b * m * Y);
        const C_d = 400;
        const k_buck = 21;
        const F_D = W_t + (k_buck * V_m * (b * C_d + W_t)) / (k_buck * V_m + Math.sqrt(b * C_d + W_t));
        const F_s = (S_n * b * m * Y) / k_f;
        const N_sf = F_s / F_D;
        const Q = (2 * T_2) / (T_1 + T_2);
        const F_w = D_P1 * b * Q * K_w;
        const _u = {
            D_P1: "mm", D_P2: "mm", C: "mm", a: "mm", d: "mm", c: "mm", h: "mm", h_k: "mm",
            D_o: "mm", D_r: "mm", D_b: "mm", b: "mm", p_b: "mm", P_c: "mm", t: "mm", m: "mm", B: "mm",
            S_space: "mm", V_m: "m/s", P: "kW", M_t: "N-m", W_t: "N", W_r: "N", W: "N", s: "MPa",
            F_D: "N", C_d: "N/mm", k_buck: "N^0.5*s/m", F_s: "N", S_n: "MPa", F_w: "N", K_w: "MPa",
            phi: "deg", n_1: "rpm", n_2: "rpm", P_d: "teeth/in",
            T_1: "teeth", T_2: "teeth", T: "teeth",
            VR: "dimless", Y: "dimless", y_form: "dimless", k_f: "dimless", Q: "dimless", N_sf: "dimless"
        };
        S = {
            sys: currentSys, P_d, m, phi, T_1, T_2, VR, n_1, n_2, D_P1, D_P2, C,
            P_c, a, d, c, h, h_k, D_o, D_r, D_b, t, S_space, B, p_b, b, V_m, P, W_t, M_t, W_r, W, s, Y, y_form,
            F_D, C_d, k_buck, k_f, S_n, F_s, N_sf, Q, K_w, F_w, _u, _names
        };
    }
    else {
        const P_d = choose([2, 3, 4, 5, 6, 8, 10, 12], rng);
        const m = convertUnitValue(1 / P_d, "in/teeth", "mm/teeth");
        const n_1 = choose([600, 900, 1150, 1200, 1750, 1800, 3600], rng);
        const n_2 = n_1 / VR;
        const b = choose([1.5, 1.75, 2.0, 2.25, 2.5], rng);
        const D_P1 = T_1 / P_d;
        const D_P2 = T_2 / P_d;
        const C = (D_P1 + D_P2) / 2;
        const P_c = Math.PI / P_d;
        const a = 1 / P_d;
        const c = kc / P_d;
        const d = (1 + kc) / P_d;
        const h = a + d;
        const h_k = 2 * a;
        const D_o = D_P1 + 2 * a;
        const D_r = D_P1 - 2 * d;
        const phiRad = convertUnitValue(phi, "°", "rad");
        const D_b = D_P1 * Math.cos(phiRad);
        const t = P_c / 2;
        const B = 0.035 / P_d;
        const S_space = t + B;
        const p_b = P_c * Math.cos(phiRad);
        const omega_1 = convertUnitValue(n_1, "rpm", "rad/s");
        const radius_ft = convertUnitValue(D_P1 / 2, "in", "ft");
        const V_m = convertUnitValue(radius_ft * omega_1, "ft/s", "ft/min");
        const W_t = choose([150, 250, 350, 500, 650, 800, 1000], rng);
        const M_t = (W_t * D_P1) / 2;
        const P = convertUnitValue(W_t * V_m, "lb_f*ft/min", "hp");
        const W_r = W_t * Math.tan(phiRad);
        const W = W_t / Math.cos(phiRad);
        const s = (W_t * P_d) / (b * Y);
        // Synthetic reference assumption: 400 N/mm, projected into the US frame.
        const C_d = convertUnitValue(400, "N/mm", "lb_f/in");
        const k_buck = 0.05;
        const F_D = W_t + (k_buck * V_m * (b * C_d + W_t)) / (k_buck * V_m + Math.sqrt(b * C_d + W_t));
        const F_s = (S_n * b * Y) / (k_f * P_d);
        const N_sf = F_s / F_D;
        const Q = (2 * T_2) / (T_1 + T_2);
        const F_w = D_P1 * b * Q * K_w;
        const _u = {
            D_P1: "in", D_P2: "in", C: "in", a: "in", d: "in", c: "in", h: "in", h_k: "in",
            D_o: "in", D_r: "in", D_b: "in", b: "in", p_b: "in", P_c: "in", t: "in", m: "mm", B: "in",
            S_space: "in", V_m: "ft/min", P: "hp", M_t: "lb-in", W_t: "lb", W_r: "lb", W: "lb", s: "psi",
            F_D: "lb", C_d: "lb_f/in", k_buck: "lb_f^0.5*min/ft", F_s: "lb", S_n: "psi", F_w: "lb", K_w: "psi",
            phi: "deg", n_1: "rpm", n_2: "rpm", P_d: "teeth/in",
            T_1: "teeth", T_2: "teeth", T: "teeth",
            VR: "dimless", Y: "dimless", y_form: "dimless", k_f: "dimless", Q: "dimless", N_sf: "dimless"
        };
        S = {
            sys: currentSys, P_d, m, phi, T_1, T_2, VR, n_1, n_2, D_P1, D_P2, C,
            P_c, a, d, c, h, h_k, D_o, D_r, D_b, t, S_space, B, p_b, b, V_m, P, W_t, M_t, W_r, W, s, Y, y_form,
            F_D, C_d, k_buck, k_f, S_n, F_s, N_sf, Q, K_w, F_w, _u, _names
        };
    }
    return S;
}

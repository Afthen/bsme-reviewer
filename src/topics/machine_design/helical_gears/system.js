/**
 * src/topics/machine_design/helical_gears/system.js
 * Clean ground truth helical gear system generator (SI and US Imperial).
 * Evaluates pure physical relations natively without hardcoded conversion factors.
 */
import { HELICAL_VARS_DB } from "@topics/machine_design/helical_gears/schema.js";
import { convertUnitValue } from "@cas/units/index.js";
import { HELICAL_GEAR_SYNTHETIC_ASSUMPTIONS } from "@topics/machine_design/common/gear_design_assumptions.js";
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
export function createGroundTruthHelicalSystem({ sys = null, rng = Math.random } = {}) {
    const selectedSys = sys || (rng() < 0.5 ? "SI" : "US");
    const isSI = selectedSys === "SI";
    const currentSys = selectedSys;
    const { s_MPa, k_f, K_w_MPa } = HELICAL_GEAR_SYNTHETIC_ASSUMPTIONS;
    const s = isSI ? s_MPa : convertUnitValue(s_MPa, "MPa", "psi");
    const K_w = isSI ? K_w_MPa : convertUnitValue(K_w_MPa, "MPa", "psi");
    const gearCandidates = [];
    for (const candidatePsi of [15, 20, 25, 30]) {
        const candidatePsiRad = convertUnitValue(candidatePsi, "°", "rad");
        for (const candidatePressureAngle of [14.5, 20]) {
            const minimumFormativeTeeth = minimumFullDepthPinionTeeth(convertUnitValue(candidatePressureAngle, "°", "rad"));
            for (const candidateTeeth of [15, 17, 19, 21, 23]) {
                const formativeTeeth = candidateTeeth / Math.pow(Math.cos(candidatePsiRad), 3);
                if (formativeTeeth >= minimumFormativeTeeth) {
                    gearCandidates.push({
                        psi: candidatePsi,
                        phi_n: candidatePressureAngle,
                        T_1: candidateTeeth,
                        T_v: formativeTeeth
                    });
                }
            }
        }
    }
    const chosenGear = choose(gearCandidates, rng);
    const { psi, phi_n, T_1, T_v } = chosenGear;
    const psiRad = convertUnitValue(psi, "°", "rad");
    const phinRad = convertUnitValue(phi_n, "°", "rad");
    const tanPhi = Math.tan(phinRad) / Math.cos(psiRad);
    const phi = convertUnitValue(Math.atan(tanPhi), "rad", "°");
    const VR_target = choose([2, 2.5, 3, 4], rng);
    const T_2 = Math.round(T_1 * VR_target);
    const VR = T_2 / T_1;
    const Y = lookupLewisFormFactor(phi_n, T_v);
    const Q = (2 * T_2) / (T_1 + T_2);
    const _names = {};
    for (const [k, meta] of Object.entries(HELICAL_VARS_DB)) {
        _names[k] = meta.aliases?.[0] ?? meta.name ?? k;
    }
    let S = {};
    if (isSI) {
        const m_n = choose([2, 2.5, 3, 4, 5], rng);
        const m = m_n / Math.cos(psiRad);
        const P_cn = Math.PI * m_n;
        const P_c = P_cn / Math.cos(psiRad);
        const P_a = P_c / Math.tan(psiRad);
        const P_d = convertUnitValue(1 / m, "teeth/mm", "teeth/in");
        const P_dn = convertUnitValue(1 / m_n, "teeth/mm", "teeth/in");
        const D_P1 = T_1 * m;
        const D_P2 = T_2 * m;
        const C = (m_n * (T_1 + T_2)) / (2 * Math.cos(psiRad));
        const b = 10 * m_n;
        const L_lead = (Math.PI * D_P1) / Math.tan(psiRad);
        const m_F = b / P_a;
        const n_1 = choose([900, 1150, 1200, 1750, 1800], rng);
        const n_2 = n_1 / VR;
        const omega_1 = convertUnitValue(n_1, "rpm", "rad/s");
        const radius_m = convertUnitValue(D_P1 / 2, "mm", "m");
        const V_m = radius_m * omega_1;
        const P = choose([10, 15, 25, 40], rng);
        const W_t = convertUnitValue(P, "kW", "W") / V_m;
        const M_t = W_t * radius_m;
        const F_a = W_t * Math.tan(psiRad);
        const W_r = W_t * tanPhi;
        const W = Math.sqrt(W_t ** 2 + W_r ** 2 + F_a ** 2);
        const F_s = (s * b * m_n * Y) / k_f;
        const C_d = 400;
        const k_buck = 21;
        const F_D = W_t + (k_buck * V_m * (W_t + b * C_d * (Math.cos(psiRad) ** 2)) * Math.cos(psiRad)) /
            (k_buck * V_m + Math.sqrt(W_t + b * C_d * (Math.cos(psiRad) ** 2)));
        const F_w = (D_P1 * b * Q * K_w) / (Math.cos(psiRad) ** 2);
        const _u = {
            D_P1: "mm", D_P2: "mm", C: "mm", P_c: "mm", P_cn: "mm", P_a: "mm", L_lead: "mm", b: "mm",
            m: "mm", m_n: "mm", V_m: "m/s", P: "kW", M_t: "N-m", W_t: "N", W_r: "N", F_a: "N", W: "N",
            s: "MPa", F_s: "N", F_D: "N", C_d: "N/mm", k_buck: "N^0.5*s/m", F_w: "N", K_w: "MPa",
            phi: "°", phi_n: "°", psi: "°", n_1: "rpm", n_2: "rpm", P_d: "teeth/in", P_dn: "teeth/in",
            T_1: "teeth", T_2: "teeth", T: "teeth", T_v: "teeth",
            VR: "dimless", Y: "dimless", m_F: "dimless", k_f: "dimless", Q: "dimless"
        };
        S = {
            sys: currentSys, psi, phi_n, phi, T_1, T_2, T_v, VR, n_1, n_2, D_P1, D_P2, C,
            m, m_n, P_d, P_dn, P_c, P_cn, P_a, L_lead, m_F, b, V_m, P, W_t, M_t, F_a, W_r, W,
            s, Y, k_f, F_s, F_D, C_d, k_buck, Q, K_w, F_w, _u, _names
        };
    }
    else {
        const P_dn = choose([8, 10, 12, 16], rng);
        const P_d = P_dn * Math.cos(psiRad);
        const m_n = convertUnitValue(1 / P_dn, "in/teeth", "mm/teeth");
        const m = convertUnitValue(1 / P_d, "in/teeth", "mm/teeth");
        const P_c = Math.PI / P_d;
        const P_cn = P_c * Math.cos(psiRad);
        const P_a = P_c / Math.tan(psiRad);
        const D_P1 = T_1 / P_d;
        const D_P2 = T_2 / P_d;
        const C = (D_P1 + D_P2) / 2;
        const b = 2.0;
        const L_lead = (Math.PI * D_P1) / Math.tan(psiRad);
        const m_F = b / P_a;
        const n_1 = choose([900, 1150, 1200, 1750, 1800], rng);
        const n_2 = n_1 / VR;
        const omega_1 = convertUnitValue(n_1, "rpm", "rad/s");
        const radius_ft = convertUnitValue(D_P1 / 2, "in", "ft");
        const V_m = convertUnitValue(radius_ft * omega_1, "ft/s", "ft/min");
        const P = choose([10, 20, 30, 50], rng);
        const W_t = convertUnitValue(P, "hp", "ft-lb_f/min") / V_m;
        const M_t = W_t * (D_P1 / 2);
        const F_a = W_t * Math.tan(psiRad);
        const W_r = W_t * tanPhi;
        const W = Math.sqrt(W_t ** 2 + W_r ** 2 + F_a ** 2);
        const F_s = (s * b * Y) / (k_f * P_dn);
        // Synthetic reference assumption: 400 N/mm, projected into the US frame.
        const C_d = convertUnitValue(400, "N/mm", "lb_f/in");
        const k_buck = 0.05;
        const F_D = W_t + (k_buck * V_m * (W_t + b * C_d * (Math.cos(psiRad) ** 2)) * Math.cos(psiRad)) /
            (k_buck * V_m + Math.sqrt(W_t + b * C_d * (Math.cos(psiRad) ** 2)));
        const F_w = (D_P1 * b * Q * K_w) / (Math.cos(psiRad) ** 2);
        const _u = {
            D_P1: "in", D_P2: "in", C: "in", P_c: "in", P_cn: "in", P_a: "in", L_lead: "in", b: "in",
            m: "mm", m_n: "mm", P_d: "teeth/in", P_dn: "teeth/in", V_m: "ft/min", P: "hp", M_t: "lb-in",
            W_t: "lb", W_r: "lb", F_a: "lb", W: "lb", s: "psi", F_s: "lb", F_D: "lb", C_d: "lb_f/in", k_buck: "lb_f^0.5*min/ft", F_w: "lb", K_w: "psi",
            phi: "°", phi_n: "°", psi: "°", n_1: "rpm", n_2: "rpm",
            T_1: "teeth", T_2: "teeth", T: "teeth", T_v: "teeth",
            VR: "dimless", Y: "dimless", m_F: "dimless", k_f: "dimless", Q: "dimless"
        };
        S = {
            sys: currentSys, psi, phi_n, phi, T_1, T_2, T_v, VR, n_1, n_2, D_P1, D_P2, C,
            m, m_n, P_d, P_dn, P_c, P_cn, P_a, L_lead, m_F, b, V_m, P, W_t, M_t, F_a, W_r, W,
            s, Y, k_f, F_s, F_D, C_d, k_buck, Q, K_w, F_w, _u, _names
        };
    }
    return S;
}

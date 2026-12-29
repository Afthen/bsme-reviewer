/**
 * Independent constant-specific-heat air-standard Brayton ground truth.
 */
import { IDEAL_BRAYTON_VARS_DB } from "@topics/powerplant_design/gas_turbine_power_plants/brayton_ideal/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createIdealBraytonSystem({ sys = "SI" } = {}) {
    const P_1 = 100, r_p = 8, P_2 = P_1 * r_p, P_3 = P_2, P_4 = P_1;
    const T_1 = 300, T_3 = 1400, gamma = 1.4, c_p = 1.005;
    const exponent = (gamma - 1) / gamma;
    const T_2 = T_1 * Math.pow(r_p, exponent), T_4 = T_3 / Math.pow(r_p, exponent);
    const m_dot = 4;
    const w_c = c_p * (T_2 - T_1), w_t = c_p * (T_3 - T_4), w_net = w_t - w_c;
    const q_in = c_p * (T_3 - T_2), q_out = c_p * (T_4 - T_1);
    const eta_th = w_net / q_in, P_net = m_dot * w_net;
    const values = { P_1, P_2, P_3, P_4, r_p, T_1, T_2, T_3, T_4, gamma, c_p, m_dot, w_c, w_t, w_net, q_in, q_out, eta_th, P_net };
    const usUnits = {
        P_1: "psi", P_2: "psi", P_3: "psi", P_4: "psi",
        T_1: "°R", T_2: "°R", T_3: "°R", T_4: "°R",
        c_p: "Btu/(lb_m*Δ°R)", m_dot: "lb_m/s",
        w_c: "Btu/lb_m", w_t: "Btu/lb_m", w_net: "Btu/lb_m",
        q_in: "Btu/lb_m", q_out: "Btu/lb_m", P_net: "Btu/s"
    };
    return projectTopicSystem(IDEAL_BRAYTON_VARS_DB, values, sys, usUnits);
}

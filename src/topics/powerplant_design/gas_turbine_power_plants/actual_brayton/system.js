/**
 * Independent real-cycle ground truth with component efficiencies and burner pressure loss.
 * This is an air-standard model with constant specific heats, not a combustion-product model.
 */
import { ACTUAL_BRAYTON_VARS_DB } from "@topics/powerplant_design/gas_turbine_power_plants/actual_brayton/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createActualBraytonSystem({ sys = "SI" } = {}) {
    const P_1 = 100, r_p = 8, P_2 = P_1 * r_p, dp_burner = 0.04, P_3 = P_2 * (1 - dp_burner), P_4 = P_1;
    const T_1 = 300, T_3 = 1400, gamma = 1.4, c_p = 1.005, eta_c = 0.84, eta_t = 0.88;
    const exponent = (gamma - 1) / gamma;
    const T_2s = T_1 * Math.pow(P_2 / P_1, exponent);
    const T_4s = T_3 * Math.pow(P_4 / P_3, exponent);
    const T_2a = T_1 + (T_2s - T_1) / eta_c;
    const T_4a = T_3 - eta_t * (T_3 - T_4s);
    const m_dot = 4;
    const w_c = c_p * (T_2a - T_1), w_t = c_p * (T_3 - T_4a), w_net = w_t - w_c;
    const q_in = c_p * (T_3 - T_2a), q_out = c_p * (T_4a - T_1);
    const eta_th = w_net / q_in, back_work_ratio = w_c / w_t, P_net = m_dot * w_net;
    const values = { P_1, P_2, P_3, P_4, r_p, dp_burner, T_1, T_2s, T_2a, T_3, T_4s, T_4a,
        gamma, c_p, eta_c, eta_t, m_dot, w_c, w_t, w_net, q_in, q_out, eta_th, back_work_ratio, P_net };
    const usUnits = {
        P_1: "psi", P_2: "psi", P_3: "psi", P_4: "psi",
        T_1: "°R", T_2s: "°R", T_2a: "°R", T_3: "°R", T_4s: "°R", T_4a: "°R",
        c_p: "Btu/(lb_m*Δ°R)", m_dot: "lb_m/s",
        w_c: "Btu/lb_m", w_t: "Btu/lb_m", w_net: "Btu/lb_m",
        q_in: "Btu/lb_m", q_out: "Btu/lb_m", P_net: "Btu/s"
    };
    return projectTopicSystem(ACTUAL_BRAYTON_VARS_DB, values, sys, usUnits);
}

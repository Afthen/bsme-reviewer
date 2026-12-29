/**
 * Independent natural-draft ground truth using ideal-gas density and flow resistance.
 */
import { CHIMNEY_VARS_DB } from "@topics/powerplant_design/steam_power_plants/chimney/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createChimneySystem({ sys = "SI" } = {}) {
    const h_chimney = 60, d_chimney = 4, L_chimney = 60, P_atm = 101325;
    const T_air = 300, T_gas = 450, R_air = 287, R_g = 290, g = 9.81;
    const m_gas = 40, f = 0.02, K_total = 0.5;
    const rho_air = P_atm / (R_air * T_air);
    const rho_gas = P_atm / (R_g * T_gas);
    const A_chimney = Math.PI * d_chimney * d_chimney / 4;
    const V_gas = m_gas / (rho_gas * A_chimney);
    const P_draft = g * h_chimney * (rho_air - rho_gas);
    const P_loss = (f * L_chimney / d_chimney + K_total) * rho_gas * V_gas * V_gas / 2;
    const P_available = P_draft - P_loss;
    const values = { h_chimney, d_chimney, L_chimney, P_atm, P_draft, P_loss, P_available,
        T_gas, T_air, R_g, R_air, rho_gas, rho_air, g, m_gas, A_chimney, V_gas, f, K_total };
    const usUnits = {
        h_chimney: "ft", d_chimney: "ft", L_chimney: "ft",
        P_atm: "psf", P_draft: "psf", P_loss: "psf", P_available: "psf",
        T_gas: "°R", T_air: "°R",
        R_g: "ft^2/(s^2*Δ°R)", R_air: "ft^2/(s^2*Δ°R)",
        rho_gas: "slug/ft^3", rho_air: "slug/ft^3",
        g: "ft/s^2", m_gas: "slug/s", A_chimney: "ft^2", V_gas: "ft/s"
    };
    return projectTopicSystem(CHIMNEY_VARS_DB, values, sys, usUnits);
}

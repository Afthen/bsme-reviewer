/**
 * Independent open-heater ground truth from an adiabatic direct-contact mixing balance.
 * Enthalpies are supplied as steam-table state data at the heater pressure.
 */
import { OPEN_FEEDWATER_VARS_DB } from "@topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createOpenFeedwaterSystem({ sys = "SI" } = {}) {
    const m_fw = 10, m_bleed = 0.8, m_out = m_fw + m_bleed;
    const h_fw_in = 600, h_bleed = 2900;
    const h_out = (m_fw * h_fw_in + m_bleed * h_bleed) / m_out;
    const y = m_bleed / m_out;
    const values = { m_fw, m_bleed, m_out, h_fw_in, h_bleed, h_out, y };
    const usUnits = { m_fw: "lb_m/s", m_bleed: "lb_m/s", m_out: "lb_m/s",
        h_fw_in: "Btu/lb_m", h_bleed: "Btu/lb_m", h_out: "Btu/lb_m" };
    return projectTopicSystem(OPEN_FEEDWATER_VARS_DB, values, sys, usUnits);
}

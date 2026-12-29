/**
 * Independent closed-heater ground truth with distinct steam-side and feedwater streams.
 * The simplified heater is steady, adiabatic to surroundings, and has no leakage.
 */
import { CLOSED_FEEDWATER_VARS_DB } from "@topics/powerplant_design/steam_power_plants/feedwater_heaters/closed_feedwater_heater/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createClosedFeedwaterSystem({ sys = "SI" } = {}) {
    const m_flow = 10, h_in = 500, h_out = 800;
    const Q_flow = m_flow * (h_out - h_in);
    const h_bleed = 2900, h_drain = 800;
    const m_bleed = Q_flow / (h_bleed - h_drain);
    const m_drain = m_bleed;
    const extraction_ratio = m_bleed / m_flow;
    const values = { m_flow, h_in, h_out, Q_flow, m_bleed, m_drain, h_bleed, h_drain, extraction_ratio };
    const usUnits = { m_flow: "lb_m/s", m_bleed: "lb_m/s", m_drain: "lb_m/s",
        h_in: "Btu/lb_m", h_out: "Btu/lb_m", h_bleed: "Btu/lb_m", h_drain: "Btu/lb_m", Q_flow: "Btu/s" };
    return projectTopicSystem(CLOSED_FEEDWATER_VARS_DB, values, sys, usUnits);
}

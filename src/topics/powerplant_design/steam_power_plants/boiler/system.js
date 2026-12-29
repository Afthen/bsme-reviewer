/**
 * Independent boiler ground truth from fuel input and supplied steam-table enthalpies.
 */
import { BOILER_VARS_DB } from "@topics/powerplant_design/steam_power_plants/boiler/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import { convertUnitValue } from "@cas/units/index.js";
export function createBoilerSystem({ sys = "SI" } = {}) {
    const m_f = 0.12, HV = 42000, Q_f = m_f * HV;
    const m_flow = 1.45, h_in = 420, h_out = 2800;
    const Q_flow = m_flow * (h_out - h_in);
    const h_fg_ref = 2257;
    const FEE = (h_out - h_in) / h_fg_ref;
    const E_eq = m_flow * FEE;
    const eta_B = Q_flow / Q_f;
    // Boiler horsepower is a registered power unit; keep its scale in the unit registry.
    const BHP_boiler = convertUnitValue(Q_flow, "kW", "boiler_hp");
    const values = { m_flow, h_in, h_out, Q_flow, m_f, HV, Q_f, h_fg_ref, FEE, E_eq, eta_B, BHP_boiler };
    const usUnits = { m_flow: "lb_m/s", h_in: "Btu/lb_m", h_out: "Btu/lb_m", Q_flow: "Btu/s",
        m_f: "lb_m/s", HV: "Btu/lb_m", Q_f: "Btu/s", h_fg_ref: "Btu/lb_m", E_eq: "lb_m/s" };
    return projectTopicSystem(BOILER_VARS_DB, values, sys, usUnits);
}

/**
 * Cooling coil with bypass and reheat ground truth, evaluated in canonical SI.
 */
import { BYPASS_AIR_VARS_DB } from "./schema.js";
import { projectTopicSystem } from "../../../../core/topic_system_projection.js";
import { convertUnitValue } from "../../../../cas/units/index.js";
import { getConstantValue } from "../../../../core/constants_registry.js";
import { saturationPressurePa } from "../../common/saturation_pressure.js";
import type { ProjectedTopicSystem, TopicSystem } from "../../../../core/topic_system_projection.js";

export interface AirHandlingSystemOptions { readonly sys?: TopicSystem; readonly rng?: () => number; }

function choose<T>(values: readonly T[], rng: () => number): T {
  const index = Math.min(values.length - 1, Math.max(0, Math.floor(rng() * values.length)));
  const value = values[index];
  if (value === undefined) throw new RangeError("Unable to select a valid Air Handling sample.");
  return value;
}

export function createBypassAirSystem({ sys = "SI", rng = Math.random }: AirHandlingSystemOptions = {}): ProjectedTopicSystem {
  const m_o = 2.0;
  const m_r = 8.0;
  const m_m = m_o + m_r;
  const y = m_o / m_m;

  const t_o = 35.0;
  const t_r = 24.0;
  const t_m = ((m_o * t_o) + (m_r * t_r)) / m_m;
  const h_o = 85.0;
  const h_r = 50.0;
  const h_m = ((m_o * h_o) + (m_r * h_r)) / m_m;

  const t_adp = 10.0;
  // The educational coil fixture fixes standard atmospheric pressure, matching
  // the Air Properties topic's declared 101.325 kPa psychrometric context.
  const P_t = 101.325;
  const t_adp_K = convertUnitValue(t_adp, "°C", "K");
  const P_ws = saturationPressurePa(t_adp_K, "liquid") / 1000;
  if (!(P_ws > 0 && P_ws < P_t)) {
    throw new RangeError("Saturated ADP vapor pressure must be positive and below total pressure.");
  }
  const W_adp = 0.622 * P_ws / (P_t - P_ws);
  const c_pa = getConstantValue("c_pa");
  const c_pv = getConstantValue("c_pv");
  const h_fg = getConstantValue("h_fg");
  const T_ref = getConstantValue("T_ref");
  const h_adp = c_pa * (t_adp - T_ref) + W_adp * (h_fg + c_pv * (t_adp - T_ref));
  const BF = choose([0.1, 0.15, 0.2, 0.25] as const, rng);
  const CF = 1 - BF;
  const t_s = t_adp + BF * (t_m - t_adp);
  const h_s = h_adp + BF * (h_m - h_adp);
  const q_c = m_m * (h_m - h_s);

  const v_o = 0.89;
  const V_o = m_o * v_o;
  const v_m = 0.86;
  const V_m = m_m * v_m;
  const v_s = 0.82;
  const V_s = m_m * v_s;

  const t_rh = t_s + 6.0;
  const q_rh = m_m * c_pa * (t_rh - t_s);
  const h_rh = h_s + (q_rh / m_m);

  return projectTopicSystem(BYPASS_AIR_VARS_DB, {
    m_o, m_r, m_m, y, t_o, t_r, t_m, t_s, t_adp, t_rh,
    h_o, h_r, h_m, h_s, h_adp, h_rh, BF, CF, q_c, q_rh,
    V_o, v_o, V_m, v_m, V_s, v_s, c_pa
  }, sys, {
    m_o: "lb_m/s", m_r: "lb_m/s", m_m: "lb_m/s",
    t_o: "°F", t_r: "°F", t_m: "°F", t_s: "°F", t_adp: "°F", t_rh: "°F",
    h_o: "Btu/lb_m", h_r: "Btu/lb_m", h_m: "Btu/lb_m", h_s: "Btu/lb_m",
    h_adp: "Btu/lb_m", h_rh: "Btu/lb_m",
    q_c: "Btu/s", q_rh: "Btu/s",
    V_o: "cfm", V_m: "cfm", V_s: "cfm",
    v_o: "ft^3/lb_m", v_m: "ft^3/lb_m", v_s: "ft^3/lb_m",
    c_pa: "Btu/(lb_m*Δ°F)"
  });
}

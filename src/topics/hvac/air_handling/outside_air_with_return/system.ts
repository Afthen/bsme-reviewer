import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
/**
 * Mixed-air handling ground truth, evaluated in canonical SI units.
 */
import { MIXED_AIR_VARS_DB } from "@topics/hvac/air_handling/outside_air_with_return/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";

export function createMixedAirSystem({ sys = "SI", rng = Math.random }: { sys?: TopicSystem; rng?: () => number } = {}): ProjectedTopicSystem {
  const choose = <T>(values: readonly T[]): T => {
    const index = Math.max(0, Math.min(values.length - 1, Math.floor(rng() * values.length)));
    return values[index]!;
  };
  const m_o = choose([1.5, 2.0, 2.5]);
  const m_r = choose([6.0, 7.5, 8.0]);
  const m_m = m_o + m_r;
  const y = m_o / m_m;

  const t_o = 35.0;
  const t_r = 24.0;
  const t_m = ((m_o * t_o) + (m_r * t_r)) / m_m;
  const h_o = 85.0;
  const h_r = 50.0;
  const h_m = ((m_o * h_o) + (m_r * h_r)) / m_m;
  const h_s = 40.0;
  const q_c = m_m * (h_m - h_s);

  const v_o = 0.89;
  const V_o = m_o * v_o;
  const v_m = 0.86;
  const V_m = m_m * v_m;

  return projectTopicSystem(MIXED_AIR_VARS_DB, {
    m_o, m_r, m_m, y, t_o, t_r, t_m, h_o, h_r, h_m, h_s, q_c, V_o, v_o, V_m, v_m
  }, sys, {
    m_o: "lb_m/s", m_r: "lb_m/s", m_m: "lb_m/s",
    t_o: "°F", t_r: "°F", t_m: "°F",
    h_o: "Btu/lb_m", h_r: "Btu/lb_m", h_m: "Btu/lb_m", h_s: "Btu/lb_m",
    q_c: "Btu/s",
    V_o: "cfm", V_m: "cfm",
    v_o: "ft^3/lb_m", v_m: "ft^3/lb_m"
  });
}

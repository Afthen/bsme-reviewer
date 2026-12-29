import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
/**
 * 100% outside-air cooling coil ground truth, evaluated in canonical SI units.
 */
import { PURE_AIR_VARS_DB } from "@topics/hvac/air_handling/pure_outside_air/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";

export function createPureAirSystem({ sys = "SI", rng = Math.random }: { sys?: TopicSystem; rng?: () => number } = {}): ProjectedTopicSystem {
  const choose = <T>(values: readonly T[]): T => {
    const index = Math.max(0, Math.min(values.length - 1, Math.floor(rng() * values.length)));
    return values[index]!;
  };
  const m_o = choose([2.5, 3.0, 4.0, 5.0, 6.0]);
  const h_o = 85.0;
  const h_s = 40.0;
  const q_c = m_o * (h_o - h_s);

  return projectTopicSystem(PURE_AIR_VARS_DB, { m_o, h_o, h_s, q_c }, sys, {
    m_o: "lb_m/s",
    h_o: "Btu/lb_m",
    h_s: "Btu/lb_m",
    q_c: "Btu/s"
  });
}

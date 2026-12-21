/**
 * 100% outside-air cooling coil ground truth, evaluated in canonical SI units.
 */
import { PURE_AIR_VARS_DB } from "./schema.js";
import { projectTopicSystem, type ProjectedTopicSystem, type TopicSystem } from "../../../../core/topic_system_projection.js";

export interface PureAirSystemOptions {
  readonly sys?: TopicSystem;
  readonly rng?: () => number;
}

export function createPureAirSystem(
  { sys = "SI", rng = Math.random }: PureAirSystemOptions = {}
): ProjectedTopicSystem {
  const m_o = [2.5, 3.0, 4.0, 5.0, 6.0][Math.floor(rng() * 5)]!;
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

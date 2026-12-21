/**
 * 100% outside-air cooling coil ground truth, evaluated in canonical SI units.
 */
import { PURE_AIR_VARS_DB } from "./schema.js";
import { projectTopicSystem } from "../../../../core/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "../../../../core/topic_system_projection.js";

export interface AirHandlingSystemOptions { readonly sys?: TopicSystem; readonly rng?: () => number; }

function choose<T>(values: readonly T[], rng: () => number): T {
  const index = Math.min(values.length - 1, Math.max(0, Math.floor(rng() * values.length)));
  const value = values[index];
  if (value === undefined) throw new RangeError("Unable to select a valid Air Handling sample.");
  return value;
}

export function createPureAirSystem({ sys = "SI", rng = Math.random }: AirHandlingSystemOptions = {}): ProjectedTopicSystem {
  const m_o = choose([2.5, 3.0, 4.0, 5.0, 6.0] as const, rng);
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

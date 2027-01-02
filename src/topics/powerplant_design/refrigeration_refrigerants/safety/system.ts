import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  m_ref: "lb_m",
  m_CO2e: "lb_m",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const m_ref = 100;
  const GWP = 1430;
  const m_CO2e = 100 * 1430;
  return projectTopicSystem(VARS, { m_ref, GWP, m_CO2e }, sys, US_UNITS);
}

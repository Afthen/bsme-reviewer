import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  m_ref: "lb_m/s",
  h_in: "Btu/lb_m",
  h_out: "Btu/lb_m",
  Q_L: "Btu/s",
  Q_ton: "Btu/s",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const m_ref = 0.5;
  const h_in = 250;
  const h_out = 450;
  const Q_L = 0.5 * (450 - 250);
  const Q_ton = 3.517;
  const TR = (0.5 * (450 - 250)) / 3.517;
  return projectTopicSystem(VARS, { m_ref, h_in, h_out, Q_L, Q_ton, TR }, sys, US_UNITS);
}

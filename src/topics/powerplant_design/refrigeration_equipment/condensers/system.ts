import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  Q_L: "Btu/s",
  W_in: "Btu/s",
  Q_H: "Btu/s",
  m_w: "lb_m/s",
  cp_w: "Btu/(lb_m*\u0394\u00b0F)",
  dT_w: "\u0394\u00b0F",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const Q_L = 100;
  const W_in = 25;
  const Q_H = 125;
  const m_w = 125 / (4.186 * 5);
  const cp_w = 4.186;
  const dT_w = 5;
  return projectTopicSystem(VARS, { Q_L, W_in, Q_H, m_w, cp_w, dT_w }, sys, US_UNITS);
}

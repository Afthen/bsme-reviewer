import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  m: "lb_m",
  h_fg: "Btu/lb_m",
  Q: "Btu/s",
  Q_ton: "Btu/s",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const m = 5000;
  const h_fg = 334;
  const t = 86400;
  const Q = (5000 * 334) / 86400;
  const Q_ton = 3.517;
  const TR = ((5000 * 334) / 86400) / 3.517;
  return projectTopicSystem(VARS, { m, h_fg, t, Q, Q_ton, TR }, sys, US_UNITS);
}

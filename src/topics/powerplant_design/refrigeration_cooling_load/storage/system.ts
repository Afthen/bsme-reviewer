import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  m: "lb_m",
  cp: "Btu/(lb_m*\u0394\u00b0F)",
  dT: "\u0394\u00b0F",
  Q: "Btu/s",
  Q_ton: "Btu/s",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const m = 1000;
  const cp = 3.5;
  const dT = 30;
  const t = 43200;
  const Q = (1000 * 3.5 * 30) / 43200;
  const Q_ton = 3.517;
  const TR = ((1000 * 3.5 * 30) / 43200) / 3.517;
  return projectTopicSystem(VARS, { m, cp, dT, t, Q, Q_ton, TR }, sys, US_UNITS);
}

import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  m: "lb_m/s",
  cp: "Btu/(lb_m*\u0394\u00b0F)",
  dT: "\u0394\u00b0F",
  Q: "Btu/s",
  Q_ton: "Btu/s",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const m = 2.0;
  const cp = 4.186;
  const dT = 20;
  const Q = 2.0 * 4.186 * 20;
  const Q_ton = 3.517;
  const TR = (2.0 * 4.186 * 20) / 3.517;
  return projectTopicSystem(VARS, { m, cp, dT, Q, Q_ton, TR }, sys, US_UNITS);
}

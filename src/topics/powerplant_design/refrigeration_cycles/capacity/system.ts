import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  m: "lb_m/s",
  h1: "Btu/lb_m",
  h4: "Btu/lb_m",
  Q_L: "Btu/s",
  Q_ton: "Btu/s",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const m = 0.22;
  const h1 = 400;
  const h4 = 240;
  const Q_L = 35.2;
  const Q_ton = 3.517;
  const TR = 35.2 / 3.517;
  return projectTopicSystem(VARS, { m, h1, h4, Q_L, Q_ton, TR }, sys, US_UNITS);
}

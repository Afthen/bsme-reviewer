import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  Q_L: "Btu/s",
  W_in: "Btu/s",
  Q_H: "Btu/s",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const Q_L = 35.2;
  const W_in = 8.0;
  const Q_H = 43.2;
  const COP_R = 4.4;
  const COP_HP = 5.4;
  return projectTopicSystem(VARS, { Q_L, W_in, Q_H, COP_R, COP_HP }, sys, US_UNITS);
}

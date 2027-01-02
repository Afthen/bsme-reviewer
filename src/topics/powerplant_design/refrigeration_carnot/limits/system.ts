import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  T_L: "\u00b0R",
  T_H: "\u00b0R",
  Q_L: "Btu/s",
  W_min: "Btu/s",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const T_L = 253;
  const T_H = 313;
  const COP_max = 253 / 60;
  const Q_L = 100;
  const W_min = 100 / (253 / 60);
  return projectTopicSystem(VARS, { T_L, T_H, COP_max, Q_L, W_min }, sys, US_UNITS);
}

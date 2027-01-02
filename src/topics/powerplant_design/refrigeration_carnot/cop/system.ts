import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  T_L: "\u00b0R",
  T_H: "\u00b0R",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const T_L = 253;
  const T_H = 313;
  const COP_R = 253 / 60;
  const COP_HP = 313 / 60;
  return projectTopicSystem(VARS, { T_L, T_H, COP_R, COP_HP }, sys, US_UNITS);
}

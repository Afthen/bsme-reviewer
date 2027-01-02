import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  T_L: "\u00b0R",
  T_H: "\u00b0R",
  dT: "\u0394\u00b0F",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const T_L = 253;
  const T_H = 313;
  const dT = 60;
  const COP_R = 253 / 60;
  return projectTopicSystem(VARS, { T_L, T_H, dT, COP_R }, sys, US_UNITS);
}

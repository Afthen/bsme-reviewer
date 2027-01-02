import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  T_low: "\u00b0R",
  T_high: "\u00b0R",
  dT: "\u0394\u00b0F",
  P_low: "psi",
  P_high: "psi",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const T_low = 263.15;
  const T_high = 313.15;
  const dT = 50;
  const P_low = 200.6;
  const P_high = 1016.6;
  const P_ratio = 1016.6 / 200.6;
  return projectTopicSystem(VARS, { T_low, T_high, dT, P_low, P_high, P_ratio }, sys, US_UNITS);
}

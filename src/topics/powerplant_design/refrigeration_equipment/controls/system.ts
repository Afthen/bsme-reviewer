import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  T_out: "\u00b0R",
  T_sat: "\u00b0R",
  SH: "\u0394\u00b0F",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const T_out = 278.15;
  const T_sat = 268.15;
  const SH = 10;
  return projectTopicSystem(VARS, { T_out, T_sat, SH }, sys, US_UNITS);
}

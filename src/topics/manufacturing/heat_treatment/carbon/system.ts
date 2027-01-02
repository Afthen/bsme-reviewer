import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  C: "%",
  limit: "%",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const C = 0.7;
  const limit = 0.6;
  return projectTopicSystem(VARS, {
    C,
    limit,
  }, sys, US_UNITS);
}

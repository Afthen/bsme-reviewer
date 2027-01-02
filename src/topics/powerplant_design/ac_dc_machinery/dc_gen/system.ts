import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const V = 220, Ia = 50, Ra = 0.2;
  const E = V + Ia * Ra;
  return projectTopicSystem(VARS, { V, Ia, Ra, E }, sys);
}
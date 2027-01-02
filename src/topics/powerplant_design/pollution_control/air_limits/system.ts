import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const ppm = 100, MW = 64, Q = 1000;
  const C = ppm * MW / 24.45;
  const E = C * Q / 1000000;
  return projectTopicSystem(VARS, { ppm, MW, C, Q, E }, sys);
}
import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const R = 0.287, T = 300, p1 = 100, p2 = 800;
  const w = R * T * Math.log(p2 / p1);
  return projectTopicSystem(VARS, { R, T, p1, p2, w }, sys);
}
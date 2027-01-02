import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const n = 1.3, R = 0.287, T1 = 300, p1 = 100, p2 = 800;
  const w = (n / (n - 1)) * R * T1 * ((p2 / p1) ** ((n - 1) / n) - 1);
  return projectTopicSystem(VARS, { n, R, T1, p1, p2, w }, sys);
}
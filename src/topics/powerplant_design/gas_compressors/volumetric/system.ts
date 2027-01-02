import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const c = 0.05, p1 = 100, p2 = 400, n = 1.3;
  const eta_v = 1 + c - c * (p2 / p1) ** (1 / n);
  return projectTopicSystem(VARS, { c, p1, p2, n, eta_v }, sys);
}
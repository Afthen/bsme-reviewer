import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const k = 45, A = 0.50, dT = 60, L = 0.020;
  const Q = k * A * dT / L;
  return projectTopicSystem(VARS, { k, A, dT, L, Q }, sys);
}
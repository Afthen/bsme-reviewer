import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const A = 0.050, v = 1.5, rho = 1.2;
  const Q = 3600 * A * v * rho;
  return projectTopicSystem(VARS, { A, v, rho, Q }, sys);
}
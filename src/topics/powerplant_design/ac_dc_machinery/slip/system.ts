import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const f = 60, P = 4;
  const ns = 120 * f / P;
  const n = 1740;
  const s = (ns - n) / ns;
  return projectTopicSystem(VARS, { f, P, ns, n, s }, sys);
}
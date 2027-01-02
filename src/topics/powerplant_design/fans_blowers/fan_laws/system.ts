import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const N1 = 1000, N2 = 1200, Q1 = 1, H1 = 10, P1 = 1;
  const Q2 = Q1 * (N2 / N1), H2 = H1 * (N2 / N1) ** 2, P2 = P1 * (N2 / N1) ** 3;
  return projectTopicSystem(VARS, { N1, N2, Q1, Q2, H1, H2, P1, P2 }, sys);
}
import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export interface PumpAffinitySystemOptions { readonly sys?: TopicSystem; readonly rng?: () => number; }
export function createSystem({ sys = "SI", rng = Math.random }: PumpAffinitySystemOptions = {}): ProjectedTopicSystem {
  const N1 = 1750, N2 = 2100, Q1 = 0.1, H1 = 30, P1 = 10000;
  const r = N2 / N1;
  const Q2 = Q1 * r, H2 = H1 * r * r, P2 = P1 * r * r * r;
  return projectTopicSystem(VARS, { N1, N2, Q1, Q2, H1, H2, P1, P2 }, sys);
}
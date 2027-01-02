import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const h = 25, A = 3.0, dT = 40;
  const Qconv = h * A * dT;
  const eps = 0.80, sigma = 5.67e-8, T1 = 500, T2 = 300;
  const Qrad = eps * sigma * A * (T1 ** 4 - T2 ** 4);
  return projectTopicSystem(VARS, { h, A, dT, Qconv, eps, sigma, T1, T2, Qrad }, sys);
}
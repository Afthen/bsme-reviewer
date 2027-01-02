import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const dT1 = 45, dT2 = 35;
  const LMTD = (dT1 - dT2) / Math.log(dT1 / dT2);
  const U = 500, A = 4.0;
  const Q = U * A * LMTD;
  return projectTopicSystem(VARS, { dT1, dT2, LMTD, U, A, Q }, sys);
}
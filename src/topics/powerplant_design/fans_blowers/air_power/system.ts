import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export interface FanAirPowerSystemOptions { readonly sys?: TopicSystem; readonly rng?: () => number; }
export function createSystem({ sys = "SI", rng = Math.random }: FanAirPowerSystemOptions = {}): ProjectedTopicSystem {
  const Q = 2.5, dp = 400, eta = 0.70;
  const P = Q * dp / eta;
  return projectTopicSystem(VARS, { Q, dp, eta, P }, sys);
}
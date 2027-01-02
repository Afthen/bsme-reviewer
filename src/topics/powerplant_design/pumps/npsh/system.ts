import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export function createSystem({ sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const p_atm = 101325, p_v = 2339, rho = 1000, g = 9.81, z = 3, h_f = 1;
  const NPSH_A = (p_atm - p_v) / (rho * g) + z - h_f;
  return projectTopicSystem(VARS, { p_atm, p_v, rho, g, z, h_f, NPSH_A }, sys);
}
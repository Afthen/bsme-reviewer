import { CANTILEVER_VARS_DB } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicGroundTruth } from "@core/knowledge/topic_system_projection.js";
/**
 * src/topics/machine_design/beams/cantilever_end_load_deflection/system.js
 * Ground truth generator for a cantilever beam with a transverse end point load.
 * Fixed synthetic exercise inputs; not an empirical beam-performance model.
 */
export function createCantileverSystem({
  sys = "SI"
}: { readonly sys?: ProjectedTopicSystem["sys"]; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const P = 1000.0;
  const L = 2.0;
  const E = 200e9;
  const I = 1.6e-6;
  const delta = P * Math.pow(L, 3) / (3 * E * I);
  return projectTopicSystem(
    CANTILEVER_VARS_DB,
    { P, L, E, I, delta } satisfies TopicGroundTruth,
    sys,
    {}
  );
}

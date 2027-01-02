import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  t0: "mm",
  tf: "mm",
  r: "%",
  eps: "dimless",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const t0 = 25;
  const tf = 18;
  const r = 28.0;
  const eps = 0.3285;
  return projectTopicSystem(VARS, {
    t0,
    tf,
    r,
    eps,
  }, sys, US_UNITS);
}

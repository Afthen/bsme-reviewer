import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  L_part: "mm",
  s: "dimless",
  L_p: "mm",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const L_part = 200;
  const s = 0.015;
  const L_p = 203;
  return projectTopicSystem(VARS, {
    L_part,
    s,
    L_p,
  }, sys, US_UNITS);
}

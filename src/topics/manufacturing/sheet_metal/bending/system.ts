import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  theta: "deg",
  R: "mm",
  t: "mm",
  K: "dimless",
  BA: "mm",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const theta = 90;
  const R = 4;
  const t = 2;
  const K = 0.33;
  const BA = 7.32;
  return projectTopicSystem(VARS, {
    theta,
    R,
    t,
    K,
    BA,
  }, sys, US_UNITS);
}

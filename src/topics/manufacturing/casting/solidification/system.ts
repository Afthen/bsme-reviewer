import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  r1: "cm",
  r2: "cm",
  ratio: "dimless",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const r1 = 0.3;
  const r2 = 0.33;
  const ratio = 1.21;
  return projectTopicSystem(VARS, {
    r1,
    r2,
    ratio,
  }, sys, US_UNITS);
}

import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  V: "V",
  I: "A",
  v: "mm/s",
  H: "J/mm",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const V = 24;
  const I = 180;
  const v = 5;
  const H = 864;
  return projectTopicSystem(VARS, {
    V,
    I,
    v,
    H,
  }, sys, US_UNITS);
}

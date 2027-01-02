import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  sleeve: "mm",
  thimble: "1",
  reading: "mm",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const sleeve = 12.5;
  const thimble = 18;
  const reading = 12.68;
  return projectTopicSystem(VARS, {
    sleeve,
    thimble,
    reading,
  }, sys, US_UNITS);
}

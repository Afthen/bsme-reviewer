import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  F: "kgf",
  D: "mm",
  d: "mm",
  HB: "kgf/mm^2",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const F = 3000;
  const D = 10;
  const d = 3.5;
  const HB = 302;
  return projectTopicSystem(VARS, {
    F,
    D,
    d,
    HB,
  }, sys, US_UNITS);
}

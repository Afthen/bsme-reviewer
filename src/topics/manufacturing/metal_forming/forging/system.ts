import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  sigma_f: "MPa",
  A: "mm^2",
  F: "N",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const sigma_f = 180;
  const A = 4000;
  const F = 720000;
  return projectTopicSystem(VARS, {
    sigma_f,
    A,
    F,
  }, sys, US_UNITS);
}

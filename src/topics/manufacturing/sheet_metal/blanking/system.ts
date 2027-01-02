import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  tau: "MPa",
  L: "mm",
  t: "mm",
  F: "N",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const tau = 300;
  const L = 157.1;
  const t = 2;
  const F = 94248;
  return projectTopicSystem(VARS, {
    tau,
    L,
    t,
    F,
  }, sys, US_UNITS);
}

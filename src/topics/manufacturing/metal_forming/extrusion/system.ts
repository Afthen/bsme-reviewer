import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  A0: "mm^2",
  Af: "mm^2",
  R: "dimless",
  k: "MPa",
  F: "N",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const A0 = 500;
  const Af = 80;
  const R = 6.25;
  const k = 300;
  const F = 275000;
  return projectTopicSystem(VARS, {
    A0,
    Af,
    R,
    k,
    F,
  }, sys, US_UNITS);
}

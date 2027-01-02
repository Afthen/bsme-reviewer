import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  D: "mm",
  n: "rev/min",
  v: "m/min",
  F_blank: "kN",
  tonnage: "kN",
  margin: "kN",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const D = 50;
  const n = 600;
  const v = 94.2;
  const F_blank = 94.2;
  const tonnage = 100;
  const margin = 5.8;
  return projectTopicSystem(VARS, {
    D,
    n,
    v,
    F_blank,
    tonnage,
    margin,
  }, sys, US_UNITS);
}

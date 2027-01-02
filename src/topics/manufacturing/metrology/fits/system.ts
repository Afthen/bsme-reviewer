import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  hole_min: "mm",
  hole_max: "mm",
  shaft_min: "mm",
  shaft_max: "mm",
  hole_tol: "mm",
  shaft_tol: "mm",
  allowance: "mm",
  largest_clearance: "mm",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const hole_min = 60.0;
  const hole_max = 60.03;
  const shaft_min = 59.94;
  const shaft_max = 59.98;
  const hole_tol = 0.03;
  const shaft_tol = 0.04;
  const allowance = 0.02;
  const largest_clearance = 0.09;
  return projectTopicSystem(VARS, {
    hole_min,
    hole_max,
    shaft_min,
    shaft_max,
    hole_tol,
    shaft_tol,
    allowance,
    largest_clearance,
  }, sys, US_UNITS);
}

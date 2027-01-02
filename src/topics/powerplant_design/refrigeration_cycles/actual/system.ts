import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  W_ideal: "Btu/s",
  W_actual: "Btu/s",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const COP_ideal = 4.8;
  const eta_c = 0.8;
  const COP_actual = 3.84;
  const W_ideal = 8.0;
  const W_actual = 10.0;
  return projectTopicSystem(VARS, { COP_ideal, eta_c, COP_actual, W_ideal, W_actual }, sys, US_UNITS);
}

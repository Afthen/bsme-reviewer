import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  h_tr: "ft",
  h_exc: "ft",
  d_tools: "ft",
  d_mach: "ft",
  h_berm: "ft",
  h_barr: "ft",
  h_shore: "ft"
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const h_tr = 1;
  const h_exc = 3;
  const d_tools = 1;
  const d_mach = 1;
  const h_berm = 1;
  const h_barr = 1;
  const h_shore = 1;
  const t_seminar = 8;
  const t_so1 = 8;
  const t_so2 = 40;
  return projectTopicSystem(VARS, {
    h_tr,
    h_exc,
    d_tools,
    d_mach,
    h_berm,
    h_barr,
    h_shore,
    t_seminar,
    t_so1,
    t_so2
  }, sys, US_UNITS);
}

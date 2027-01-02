import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";

const US_UNITS = Object.freeze({
  A: "mm^2",
  L: "mm",
  rho: "g/cm^3",
  m: "g",
  eta: "dimless",
  m_e: "g",
});

export function createSystem({ sys = "SI" }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}): ProjectedTopicSystem {
  const A = 25;
  const L = 300;
  const rho = 7.85;
  const m = 58.9;
  const eta = 0.65;
  const m_e = 90.6;
  return projectTopicSystem(VARS, {
    A,
    L,
    rho,
    m,
    eta,
    m_e,
  }, sys, US_UNITS);
}

import { VARS } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export interface PumpPowerSystemOptions { readonly sys?: TopicSystem; readonly rng?: () => number; }
function sample(rng: () => number, min: number, max: number): number { const u = rng(); if (!Number.isFinite(u) || u < 0 || u >= 1) throw new RangeError("random source must return values in [0, 1)."); return min + u * (max - min); }
export function createSystem({ sys = "SI", rng = Math.random }: PumpPowerSystemOptions = {}): ProjectedTopicSystem {
  const rho = 1000, g = 9.81, Q = 0.05, H = 20, eta = 0.75;
  const P_w = rho * g * Q * H, P_b = P_w / eta;
  return projectTopicSystem(VARS, { rho, g, Q, H, eta, P_w, P_b }, sys);
}
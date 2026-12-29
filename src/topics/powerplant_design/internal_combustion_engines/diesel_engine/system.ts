/**
 * Synthetic stationary-diesel teaching scenario, calculated in canonical SI.
 * Sampled brake power, efficiencies, and heating value are exercise inputs,
 * not measured or representative engine-performance data.
 */
import { DIESEL_ENGINE_VARS_DB } from "@topics/powerplant_design/internal_combustion_engines/diesel_engine/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicGroundTruth, TopicSystem } from "@core/knowledge/topic_system_projection.js";

export function createDieselEngineSystem(
  { sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}
): ProjectedTopicSystem {
  const BP = [1000, 1500, 2000, 2500, 3000][Math.floor(rng() * 5)]!;
  const eta_m = [0.82, 0.85, 0.88, 0.90][Math.floor(rng() * 4)]!;
  const IP = BP / eta_m;
  const FP = IP - BP;
  const HV = [42000, 43000, 44000, 45000][Math.floor(rng() * 4)]!;
  const eta_th = [0.35, 0.38, 0.40, 0.42][Math.floor(rng() * 4)]!;
  const Q_f = BP / eta_th;
  const m_f = Q_f / HV;
  const eta_ith = IP / Q_f;
  const bsfc = (m_f * 3600) / BP;
  const isfc = (m_f * 3600) / IP;
  const eta_g = [0.92, 0.94, 0.95, 0.96][Math.floor(rng() * 4)]!;
  const EP = BP * eta_g;

  return projectTopicSystem(DIESEL_ENGINE_VARS_DB, {
    BP, IP, FP, EP, Q_f, m_f, HV, eta_m, eta_th, eta_ith, eta_g, bsfc, isfc
  } satisfies TopicGroundTruth, sys, {
    BP: "hp", IP: "hp", FP: "hp", EP: "hp",
    Q_f: "Btu/s", m_f: "lb_m/s", HV: "Btu/lb_m"
  });
}

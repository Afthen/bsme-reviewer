/**
 * Ideal air-standard Diesel-cycle teaching model, calculated in canonical SI.
 * Fixed k, cp, and cv are synthetic constant-property exercise assumptions,
 * not a variable-property air model or empirical engine-performance dataset.
 */
import { DIESEL_CYCLE_VARS_DB } from "@topics/powerplant_design/internal_combustion_engines/diesel_cycle/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicGroundTruth, TopicSystem } from "@core/knowledge/topic_system_projection.js";

export function createDieselCycleSystem(
  { sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}
): ProjectedTopicSystem {
  const r_k = [14.0, 16.0, 18.0, 20.0, 22.0][Math.floor(rng() * 5)]!;
  const r_c = [1.5, 2.0, 2.5, 3.0][Math.floor(rng() * 4)]!;
  const r_e = r_k / r_c;
  const k = 1.4;
  const c_p = 1.0062;
  const c_v = 0.7186;
  const T_1 = 300.0;
  const T_2 = T_1 * Math.pow(r_k, k - 1);
  const T_3 = T_2 * r_c;
  const T_4 = T_3 / Math.pow(r_e, k - 1);
  const Q_A = c_p * (T_3 - T_2);
  const Q_R = c_v * (T_4 - T_1);
  const W_net = Q_A - Q_R;
  const e_th = W_net / Q_A;

  return projectTopicSystem(DIESEL_CYCLE_VARS_DB, {
    r_k, r_c, r_e, k, T_1, T_2, T_3, T_4, c_p, c_v, Q_A, Q_R, W_net, e_th
  } satisfies TopicGroundTruth, sys, {
    T_1: "°R", T_2: "°R", T_3: "°R", T_4: "°R",
    c_p: "Btu/(lb_m*Δ°R)", c_v: "Btu/(lb_m*Δ°R)",
    Q_A: "Btu/lb_m", Q_R: "Btu/lb_m", W_net: "Btu/lb_m"
  });
}

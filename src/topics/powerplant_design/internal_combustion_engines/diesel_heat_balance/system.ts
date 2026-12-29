/**
 * Synthetic diesel heat-balance teaching scenario, calculated in canonical SI.
 * Heat fractions and cooling-water temperature rise are exercise inputs;
 * constant water specific heat is used only to close the teaching balance.
 */
import { DIESEL_HEAT_BALANCE_VARS_DB } from "@topics/powerplant_design/internal_combustion_engines/diesel_heat_balance/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicGroundTruth, TopicSystem } from "@core/knowledge/topic_system_projection.js";

export function createDieselHeatBalanceSystem(
  { sys = "SI", rng = Math.random }: { readonly sys?: TopicSystem; readonly rng?: () => number } = {}
): ProjectedTopicSystem {
  const Q_f = [4000, 5000, 6000, 7000][Math.floor(rng() * 4)]!;
  const pct_ip = [35, 36, 38, 40][Math.floor(rng() * 4)]!;
  const pct_cw = [25, 26, 28, 30][Math.floor(rng() * 4)]!;
  const pct_exh = [20, 22, 24, 26][Math.floor(rng() * 4)]!;
  const pct_rad = 100 - (pct_ip + pct_cw + pct_exh);

  const Q_ip = Q_f * (pct_ip / 100);
  const Q_cw = Q_f * (pct_cw / 100);
  const Q_exh = Q_f * (pct_exh / 100);
  const Q_rad = Q_f * (pct_rad / 100);
  const cp_w = 4.187;
  const dT_cw = [5, 8, 10, 12][Math.floor(rng() * 4)]!;
  const m_cw = Q_cw / (cp_w * dT_cw);

  return projectTopicSystem(DIESEL_HEAT_BALANCE_VARS_DB, {
    Q_f, Q_ip, Q_cw, Q_exh, Q_rad, m_cw, dT_cw, cp_w,
    pct_ip, pct_cw, pct_exh, pct_rad
  } satisfies TopicGroundTruth, sys, {
    Q_f: "Btu/s", Q_ip: "Btu/s", Q_cw: "Btu/s", Q_exh: "Btu/s", Q_rad: "Btu/s",
    m_cw: "lb_m/s", dT_cw: "Δ°F", cp_w: "Btu/(lb_m*Δ°F)"
  });
}

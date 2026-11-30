/**
 * Psychrometric ground truth is evaluated in canonical SI units, then projected
 * into the requested system at the output boundary.
 */
import { AIR_PROPERTIES_VARS_DB } from "./schema.js";
import { makeDraw } from "../../../core/unit_sampler.js";
import { convertUnitValue } from "../../../cas/units/index.js";
import { projectTopicSystem } from "../../../core/topic_system_projection.js";

export function createAirPropertiesSystem({ sys = "SI" } = {}) {
  const draw = makeDraw(AIR_PROPERTIES_VARS_DB);
  const t_db = draw("t_db");
  const t_wb = draw("t_wb", { hi: Math.min(AIR_PROPERTIES_VARS_DB.t_wb.typical[1], t_db - 3) });
  const P_t = 101.325;
  const t_db_K = convertUnitValue(t_db, "°C", "K");
  const t_wb_K = convertUnitValue(t_wb, "°C", "K");

  const P_sat = 100 * Math.exp(14.43509 - 5333.33 / t_db_K);
  const P_wb = 100 * Math.exp(14.43509 - 5333.33 / t_wb_K);
  const P_v = P_wb - (P_t * (t_db - t_wb)) / 1500;
  const t_dp_K = 5333.33 / (14.43509 - Math.log(P_v / 100));
  const t_dp = convertUnitValue(t_dp_K, "K", "°C");

  const W = (0.622 * P_v) / (P_t - P_v);
  const RH = P_v / P_sat;
  const h = 1.0062 * t_db + W * (2501 + 1.88 * t_db);
  const P_a = P_t - P_v;
  const v = (0.287 * t_db_K) / (P_t - P_v);
  const Q_s = draw("Q_s");
  const Q_l = draw("Q_l");
  const Q_t = Q_s + Q_l;
  const SHR = Q_s / Q_t;

  return projectTopicSystem(AIR_PROPERTIES_VARS_DB, {
    P_v, P_sat, P_wb, P_t, P_a, t_db, t_wb, t_dp, W, RH, h, v, SHR, Q_s, Q_l, Q_t
  }, sys, {
    P_v: "psi", P_sat: "psi", P_wb: "psi", P_t: "psi", P_a: "psi",
    t_db: "°F", t_wb: "°F", t_dp: "°F",
    h: "Btu/lb_m", v: "ft^3/lb_m",
    Q_s: "Btu/s", Q_l: "Btu/s", Q_t: "Btu/s"
  });
}

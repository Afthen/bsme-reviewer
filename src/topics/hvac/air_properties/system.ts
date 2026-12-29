/**
 * Psychrometric ground truth is evaluated in canonical SI units, then projected
 * into the requested system at the output boundary.
 */
import { AIR_PROPERTIES_VARS_DB } from "@topics/hvac/air_properties/schema.js";
import type { TopicSystem, ProjectedTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { DewFrostPointResult } from "@topics/hvac/common/saturation_pressure.js";
import { makeDraw } from "@core/physics/unit_sampler.js";
import { convertUnitValue } from "@cas/units/index.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import { getConstantValue } from "@core/physics/constants_registry.js";
import { saturationPressurePa, dewFrostPointFromPressurePa } from "@topics/hvac/common/saturation_pressure.js";

export interface AirPropertiesSystemOptions { readonly sys?: TopicSystem; readonly rng?: () => number; }

export function createAirPropertiesSystem({ sys = "SI", rng = Math.random }: AirPropertiesSystemOptions = {}): ProjectedTopicSystem {
  const draw = makeDraw(AIR_PROPERTIES_VARS_DB, rng);
  const t_db = draw("t_db");
  const wetBulbRange = AIR_PROPERTIES_VARS_DB.t_wb.typical;
  if (!wetBulbRange) throw new Error("Wet-bulb sampling range is missing.");
  const t_wb = draw("t_wb", { hi: Math.min(wetBulbRange[1], t_db - 3) });
  const P_t = 101.325;
  const P_ref = getConstantValue("P_ref");
  const T_const = getConstantValue("T_const");
  const T_scale = getConstantValue("T_scale");
  const c_pa = getConstantValue("c_pa");
  const c_pv = getConstantValue("c_pv");
  const h_fg = getConstantValue("h_fg");
  const R_da = getConstantValue("R_da");
  const T_ref = getConstantValue("T_ref");
  const t_db_K = convertUnitValue(t_db, "°C", "K");
  const t_wb_K = convertUnitValue(t_wb, "°C", "K");

  const P_sat = saturationPressurePa(t_db_K, "auto") / 1000;
  const P_wb = saturationPressurePa(t_wb_K, "auto") / 1000;
  const P_v = P_wb - (P_t * (t_db - t_wb)) / T_scale;
  const dewFrostPoint: DewFrostPointResult = dewFrostPointFromPressurePa(P_v * 1000);
  const t_dp = convertUnitValue(dewFrostPoint.temperatureK, "K", "°C");

  const W = (0.622 * P_v) / (P_t - P_v);
  const RH = P_v / P_sat;
  const h = c_pa * (t_db - T_ref) + W * (h_fg + c_pv * (t_db - T_ref));
  const P_a = P_t - P_v;
  const v = (R_da * t_db_K) / (P_t - P_v);
  const Q_s = draw("Q_s");
  const Q_l = draw("Q_l");
  const Q_t = Q_s + Q_l;
  const SHR = Q_s / Q_t;

  const projected = projectTopicSystem(AIR_PROPERTIES_VARS_DB, {
    P_v, P_sat, P_wb, P_t, P_a, t_db, t_wb, t_dp, W, RH, h, v, SHR, Q_s, Q_l, Q_t,
    P_ref, T_const, T_scale, c_pa, c_pv, h_fg, R_da, T_ref
  }, sys, {
    P_v: "psi", P_sat: "psi", P_wb: "psi", P_t: "psi", P_a: "psi",
    t_db: "°F", t_wb: "°F", t_dp: "°F",
    h: "Btu/lb_m", v: "ft^3/lb_m",
    P_ref: "psi", T_const: "Δ°R", T_scale: "Δ°R",
    c_pa: "Btu/(lb_m*Δ°R)", c_pv: "Btu/(lb_m*Δ°R)",
    h_fg: "Btu/lb_m", R_da: "Btu/(lb_m*Δ°R)", T_ref: "°F",
    Q_s: "Btu/s", Q_l: "Btu/s", Q_t: "Btu/s"
  });
  const dewPointName = dewFrostPoint.phase === "ice"
    ? "Frost Point Temperature"
    : dewFrostPoint.phase === "boundary"
      ? "Dew/Frost Point Temperature (0°C phase boundary)"
      : "Dew Point Temperature";
  return { ...projected, _names: { ...projected._names, t_dp: dewPointName } };
}

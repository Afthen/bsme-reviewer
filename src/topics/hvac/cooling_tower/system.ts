/**
 * Cooling tower ground truth generator supporting SI, US Imperial, and MIXED modes.
 *
 * MIXED retains the existing exercise behavior: it reports the MIXED selection
 * mode while using the canonical SI value set and SI display units.
 */
import { convertUnitValue } from "@cas/units/index.js";
import { sampleSystemMode } from "@core/physics/unit_sampler.js";
import { TOWER_VARS_DB } from "@topics/hvac/cooling_tower/schema.js";
import { COOLING_TOWER_SYNTHETIC_ASSUMPTIONS } from "@topics/hvac/cooling_tower/assumptions.js";

type CoolingTowerMode = ReturnType<typeof sampleSystemMode>;
type CoolingTowerValues = {
  readonly t_w1: number; readonly t_w2: number; readonly t_wb1: number;
  readonly R_ct: number; readonly A_ct: number; readonly eta_ct: number;
  readonly h_1: number; readonly h_2: number; readonly W_1: number; readonly W_2: number; readonly v_1: number;
  readonly m_w: number; readonly c_pw: number; readonly rho_w: number; readonly Q_rej: number;
  readonly m_a: number; readonly LG: number; readonly V_a: number; readonly V_w: number;
  readonly m_evap: number; readonly f_drift: number; readonly m_drift: number;
  readonly COC: number; readonly m_bd: number; readonly m_mu: number;
};
export interface CoolingTowerSystemOptions {
  readonly sys?: CoolingTowerMode | null;
  readonly rng?: () => number;
}
export interface CoolingTowerSystem extends CoolingTowerValues {
  readonly sys: CoolingTowerMode;
  readonly _names: Readonly<Record<string, string>>;
  readonly _u: Readonly<Record<string, string>>;
}

function choose<T>(values: readonly T[], rng: () => number): T {
  const index = Math.max(0, Math.min(values.length - 1, Math.floor(rng() * values.length)));
  const value = values[index];
  if (value === undefined) throw new RangeError("Cooling tower sample set is empty.");
  return value;
}

export function createCoolingTowerSystem(
  { sys = null, rng = Math.random }: CoolingTowerSystemOptions = {}
): CoolingTowerSystem {
  const mode = sampleSystemMode(sys);
  const isUS = mode === "US";
  let values: CoolingTowerValues;
  let units: Record<string, string>;

  if (isUS) {
    const t_w1 = choose([96.0, 100.0, 105.0], rng);
    const t_w2 = choose([85.0, 88.0, 90.0], rng);
    const t_wb1 = 78.0;
    const R_ct = t_w1 - t_w2;
    const A_ct = t_w2 - t_wb1;
    const eta_ct = (R_ct / (R_ct + A_ct)) * 100;

    const h_1 = 41.5; const W_1 = 0.015;
    const h_2 = 58.0; const W_2 = 0.028;
    const v_1 = 14.0;
    const m_w = choose([8000.0, 10000.0, 12000.0], rng);
    const c_pw = convertUnitValue(
      COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.waterSpecificHeatKJPerKgK,
      "kJ/(kg*ΔK)", "Btu/(lb_m*Δ°R)"
    );
    const rho_w = convertUnitValue(
      COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.waterDensityKgPerM3,
      "kg/m^3", "lb_m/ft^3"
    );
    const Q_rej = m_w * c_pw * R_ct;
    const m_a = Q_rej / (h_2 - h_1);
    const LG = m_w / m_a;
    const V_a = m_a * v_1;
    const V_w = (m_w / rho_w) * (1728 / 231);
    const m_evap = m_a * (W_2 - W_1);
    const f_drift = COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.driftFractionPercent;
    const m_drift = (f_drift / 100) * m_w;
    const feasibleCOC = [3.0, 4.0, 5.0].filter(candidate =>
      m_evap / (candidate - 1) - m_drift >= 0
    );
    if (feasibleCOC.length === 0) {
      throw new RangeError("No sampled cycles-of-concentration value is feasible for the selected evaporation and drift losses.");
    }
    const COC = choose(feasibleCOC, rng);
    const m_bd = m_evap / (COC - 1) - m_drift;
    const m_mu = m_evap + m_bd + m_drift;
    values = { t_w1, t_w2, t_wb1, R_ct, A_ct, eta_ct, h_1, h_2, W_1, W_2, v_1, m_w, c_pw, rho_w, Q_rej, m_a, LG, V_a, V_w, m_evap, f_drift, m_drift, COC, m_bd, m_mu };
    units = {
      t_w1: "°F", t_w2: "°F", t_wb1: "°F", R_ct: "Δ°F", A_ct: "Δ°F", eta_ct: "%",
      h_1: "Btu/lb_m", h_2: "Btu/lb_m", W_1: "dimless", W_2: "dimless", v_1: "ft^3/lb_m",
      m_w: "lb_m/min", c_pw: "Btu/(lb_m*Δ°R)", rho_w: "lb_m/ft^3",
      Q_rej: "Btu/min", m_a: "lb_m/min", LG: "dimless", V_a: "cfm", V_w: "gpm",
      m_evap: "lb_m/min", f_drift: "%", m_drift: "lb_m/min", COC: "dimless",
      m_bd: "lb_m/min", m_mu: "lb_m/min"
    };
  } else {
    const t_w1 = choose([34.0, 36.0, 38.0], rng);
    const t_w2 = choose([27.0, 29.0, 30.0], rng);
    const t_wb1 = 24.0;
    const R_ct = t_w1 - t_w2;
    const A_ct = t_w2 - t_wb1;
    const eta_ct = (R_ct / (R_ct + A_ct)) * 100;

    const h_1 = 72.0; const W_1 = 0.014;
    const h_2 = 95.0; const W_2 = 0.027;
    const v_1 = 0.875;
    const m_w = choose([80.0, 100.0, 120.0], rng);
    const c_pw = COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.waterSpecificHeatKJPerKgK;
    const rho_w = COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.waterDensityKgPerM3;
    const Q_rej = m_w * c_pw * R_ct;
    const m_a = Q_rej / (h_2 - h_1);
    const LG = m_w / m_a;
    const V_a = m_a * v_1;
    const V_w = convertUnitValue(m_w / rho_w, "m^3/s", "L/s");
    const m_evap = m_a * (W_2 - W_1);
    const f_drift = COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.driftFractionPercent;
    const m_drift = (f_drift / 100) * m_w;
    const feasibleCOC = [3.0, 4.0, 5.0].filter(candidate =>
      m_evap / (candidate - 1) - m_drift >= 0
    );
    if (feasibleCOC.length === 0) {
      throw new RangeError("No sampled cycles-of-concentration value is feasible for the selected evaporation and drift losses.");
    }
    const COC = choose(feasibleCOC, rng);
    const m_bd = m_evap / (COC - 1) - m_drift;
    const m_mu = m_evap + m_bd + m_drift;
    values = { t_w1, t_w2, t_wb1, R_ct, A_ct, eta_ct, h_1, h_2, W_1, W_2, v_1, m_w, c_pw, rho_w, Q_rej, m_a, LG, V_a, V_w, m_evap, f_drift, m_drift, COC, m_bd, m_mu };
    units = {
      t_w1: "°C", t_w2: "°C", t_wb1: "°C", R_ct: "Δ°C", A_ct: "Δ°C", eta_ct: "%",
      h_1: "kJ/kg", h_2: "kJ/kg", W_1: "dimless", W_2: "dimless", v_1: "m^3/kg",
      m_w: "kg/s", c_pw: "kJ/(kg*ΔK)", rho_w: "kg/m^3",
      Q_rej: "kW", m_a: "kg/s", LG: "dimless", V_a: "m^3/s", V_w: "L/s",
      m_evap: "kg/s", f_drift: "%", m_drift: "kg/s", COC: "dimless",
      m_bd: "kg/s", m_mu: "kg/s"
    };
  }

  const names: Record<string, string> = {};
  for (const [key, metadata] of Object.entries(TOWER_VARS_DB)) {
    names[key] = metadata.aliases?.[0] || metadata.name || key;
  }
  names.c_pw = "Liquid Water Specific Heat (Fixed 25°C Reference)";
  return { sys: mode, ...values, _names: names, _u: units };
}

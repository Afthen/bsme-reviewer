/**
 * Canonical-SI ground-truth generator for industrial air dryers.
 *
 * SI and US retain independent source scenarios and randomized givens. US
 * source values are normalized at the boundary; all mass, moisture, air-flow,
 * and heat-balance calculations then run in the schema's canonical SI units.
 */
import { convertUnitValue } from "@cas/units/index.js";
import { projectTopicSystem, type ProjectedTopicSystem, type TopicSystem } from "@core/knowledge/topic_system_projection.js";
import { DRYER_VARS_DB } from "@topics/hvac/dryers/schema.js";

export interface DryerSystemOptions {
  readonly sys?: TopicSystem;
  readonly rng?: () => number;
}

const US_UNITS = Object.freeze({
  m_f: "lb_m/min", m_p: "lb_m/min", m_s: "lb_m/min", m_w: "lb_m/min",
  M_w1: "%", M_w2: "%", X_1: "dimless", X_2: "dimless",
  m_a: "lb_m/min", W_1: "dimless", W_2: "dimless",
  v_1: "ft^3/lb_m", V_a: "cfm",
  t_a1: "°F", t_a2: "°F", t_evap: "°F", c_pa: "Btu/(lb_m*Δ°F)",
  Q_h: "Btu/min", h_fg: "Btu/lb_m", Q_evap: "Btu/min", eta_d: "%"
} satisfies Readonly<Record<string, string>>);

function choose<T>(values: readonly T[], rng: () => number): T {
  const index = Math.max(0, Math.min(values.length - 1, Math.floor(rng() * values.length)));
  const value = values[index];
  if (value === undefined) throw new RangeError("Dryer sample set is empty.");
  return value;
}

export function createDryerSystem(
  { sys = "SI", rng = Math.random }: DryerSystemOptions = {}
): ProjectedTopicSystem {
  const isUS = sys === "US";
  // Fixed representative evaporation state; h_fg is a rounded educational value
  // (2400 kJ/kg) within 0.5% of the ASHRAE 38°C reference (2411 kJ/kg).
  const t_evap = 38;
  const h_fg = 2400;

  const M_w1 = choose([55, 60, 65], rng);
  const M_w2 = choose([10, 12, 15], rng);
  const W_1 = 0.012;
  const W_2 = 0.032;

  const source = isUS
    ? {
        m_f: convertUnitValue(choose([100, 120, 150], rng), "lb_m/min", "kg/s"),
        v_1: convertUnitValue(13.9, "ft^3/lb_m", "m^3/kg"),
        t_a1: convertUnitValue(80, "°F", "°C"),
        t_a2: convertUnitValue(choose([185, 200, 220], rng), "°F", "°C"),
        c_pa: convertUnitValue(0.24, "Btu/(lb_m*Δ°F)", "kJ/kg-ΔK")
      }
    : {
        m_f: choose([1, 1.5, 2], rng),
        v_1: 0.87,
        t_a1: 28,
        t_a2: choose([85, 95, 105], rng),
        c_pa: 1.0062
      };

  const w1Fraction = M_w1 / 100;
  const w2Fraction = M_w2 / 100;
  const X_1 = w1Fraction / (1 - w1Fraction);
  const X_2 = w2Fraction / (1 - w2Fraction);
  const { m_f, v_1, t_a1, t_a2, c_pa } = source;
  const m_s = m_f * (1 - w1Fraction);
  const m_p = m_s / (1 - w2Fraction);
  const m_w = m_f - m_p;
  const m_a = m_w / (W_2 - W_1);
  const V_a = m_a * v_1;
  const Q_h = m_a * c_pa * (t_a2 - t_a1);
  const Q_evap = m_w * h_fg;
  const eta_d = (Q_evap / Q_h) * 100;

  const values = {
    m_f, m_p, m_s, m_w, M_w1, M_w2, X_1, X_2,
    m_a, W_1, W_2, v_1, V_a, t_a1, t_a2, t_evap, c_pa,
    Q_h, h_fg, Q_evap, eta_d
  };
  return projectTopicSystem(DRYER_VARS_DB, values, sys, US_UNITS);
}

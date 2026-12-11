/**
 * src/topics/hvac/cooling_tower/system.js
 * Cooling Tower Ground Truth Generator supporting SI, US Imperial, and Mixed modes.
 */

import { TOWER_VARS_DB } from "./schema.js";
import { convertUnitValue } from "../../../cas/units/index.js";
import { sampleSystemMode } from "../../../core/unit_sampler.js";
import { COOLING_TOWER_SYNTHETIC_ASSUMPTIONS } from "./assumptions.js";

export function createCoolingTowerSystem({ sys = null, rng = Math.random } = {}) {
  const mode = sampleSystemMode(sys);
  const isUS = mode === "US";

  let t_w1, t_w2, t_wb1, R_ct, A_ct, eta_ct;
  let h_1, h_2, W_1, W_2, v_1;
  let m_w, c_pw, rho_w, Q_rej, m_a, LG, V_a, V_w;
  let m_evap, f_drift, m_drift, COC, m_bd, m_mu, _u;

  if (isUS) {
    // Pure US Imperial
    t_w1 = [96.0, 100.0, 105.0][Math.floor(rng() * 3)]; // °F
    t_w2 = [85.0, 88.0, 90.0][Math.floor(rng() * 3)];    // °F
    t_wb1 = 78.0;                                                // °F

    R_ct = t_w1 - t_w2;
    A_ct = t_w2 - t_wb1;
    eta_ct = (R_ct / (R_ct + A_ct)) * 100;                       // %

    h_1 = 41.5; W_1 = 0.015; // Btu/lb, dimless
    h_2 = 58.0; W_2 = 0.028; // Btu/lb, dimless
    v_1 = 14.0;              // ft^3/lbm

    m_w = [8000.0, 10000.0, 12000.0][Math.floor(rng() * 3)]; // lb/min
    c_pw = convertUnitValue(COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.waterSpecificHeatKJPerKgK, "kJ/(kg*ΔK)", "Btu/(lb_m*Δ°R)");
    rho_w = convertUnitValue(COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.waterDensityKgPerM3, "kg/m^3", "lb_m/ft^3");

    Q_rej = m_w * c_pw * R_ct;                    // Btu/min
    m_a = Q_rej / (h_2 - h_1);                    // lb/min
    LG = m_w / m_a;                               // dimless
    V_a = m_a * v_1;                              // cfm
    V_w = (m_w / rho_w) * (1728 / 231);           // gpm (1 ft^3 = 1728/231 gal)

    m_evap = m_a * (W_2 - W_1);                   // lb/min
    f_drift = COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.driftFractionPercent; // synthetic % assumption
    m_drift = (f_drift / 100) * m_w;              // lb/min
    const feasibleCOC = [3.0, 4.0, 5.0].filter(candidate =>
      m_evap / (candidate - 1) - m_drift >= 0
    );
    if (feasibleCOC.length === 0) {
      throw new RangeError("No sampled cycles-of-concentration value is feasible for the selected evaporation and drift losses.");
    }
    COC = feasibleCOC[Math.floor(rng() * feasibleCOC.length)];
    m_bd = m_evap / (COC - 1) - m_drift;          // lb/min; drift is part of concentrated outlet
    m_mu = m_evap + m_bd + m_drift;               // lb/min

    _u = {
      t_w1: "°F", t_w2: "°F", t_wb1: "°F", R_ct: "Δ°F", A_ct: "Δ°F", eta_ct: "%",
      h_1: "Btu/lb_m", h_2: "Btu/lb_m", W_1: "dimless", W_2: "dimless", v_1: "ft^3/lb_m",
      m_w: "lb_m/min", c_pw: "Btu/(lb_m*Δ°R)", rho_w: "lb_m/ft^3",
      Q_rej: "Btu/min", m_a: "lb_m/min", LG: "dimless", V_a: "cfm", V_w: "gpm",
      m_evap: "lb_m/min", f_drift: "%", m_drift: "lb_m/min", COC: "dimless",
      m_bd: "lb_m/min", m_mu: "lb_m/min"
    };
  } else {
    // Pure SI
    t_w1 = [34.0, 36.0, 38.0][Math.floor(rng() * 3)]; // °C
    t_w2 = [27.0, 29.0, 30.0][Math.floor(rng() * 3)]; // °C
    t_wb1 = 24.0;                                             // °C

    R_ct = t_w1 - t_w2;
    A_ct = t_w2 - t_wb1;
    eta_ct = (R_ct / (R_ct + A_ct)) * 100;                    // %

    h_1 = 72.0; W_1 = 0.014; // kJ/kg, dimless
    h_2 = 95.0; W_2 = 0.027; // kJ/kg, dimless
    v_1 = 0.875;             // m^3/kg

    m_w = [80.0, 100.0, 120.0][Math.floor(rng() * 3)]; // kg/s
    c_pw = COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.waterSpecificHeatKJPerKgK; // kJ/(kg*ΔK), fixed at 25°C
    rho_w = COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.waterDensityKgPerM3; // kg/m^3, fixed at 25°C

    Q_rej = m_w * c_pw * R_ct;       // kW
    m_a = Q_rej / (h_2 - h_1);       // kg/s
    LG = m_w / m_a;                  // dimless
    V_a = m_a * v_1;                 // m^3/s
    V_w = convertUnitValue(m_w / rho_w, "m^3/s", "L/s"); // L/s

    m_evap = m_a * (W_2 - W_1);      // kg/s
    f_drift = COOLING_TOWER_SYNTHETIC_ASSUMPTIONS.driftFractionPercent; // synthetic % assumption
    m_drift = (f_drift / 100) * m_w; // kg/s
    const feasibleCOC = [3.0, 4.0, 5.0].filter(candidate =>
      m_evap / (candidate - 1) - m_drift >= 0
    );
    if (feasibleCOC.length === 0) {
      throw new RangeError("No sampled cycles-of-concentration value is feasible for the selected evaporation and drift losses.");
    }
    COC = feasibleCOC[Math.floor(rng() * feasibleCOC.length)];
    m_bd = m_evap / (COC - 1) - m_drift; // kg/s; drift is part of concentrated outlet
    m_mu = m_evap + m_bd + m_drift;  // kg/s

    _u = {
      t_w1: "°C", t_w2: "°C", t_wb1: "°C", R_ct: "Δ°C", A_ct: "Δ°C", eta_ct: "%",
      h_1: "kJ/kg", h_2: "kJ/kg", W_1: "dimless", W_2: "dimless", v_1: "m^3/kg",
      m_w: "kg/s", c_pw: "kJ/(kg*ΔK)", rho_w: "kg/m^3",
      Q_rej: "kW", m_a: "kg/s", LG: "dimless", V_a: "m^3/s", V_w: "L/s",
      m_evap: "kg/s", f_drift: "%", m_drift: "kg/s", COC: "dimless",
      m_bd: "kg/s", m_mu: "kg/s"
    };
  }

  const _names = {};
  for (const [k, meta] of Object.entries(TOWER_VARS_DB)) {
    _names[k] = meta.aliases?.[0] || meta.name;
  }
  _names.c_pw = "Liquid Water Specific Heat (Fixed 25°C Reference)";

  return {
    sys: mode,
    t_w1, t_w2, t_wb1, R_ct, A_ct, eta_ct,
    h_1, h_2, W_1, W_2, v_1,
    m_w, c_pw, rho_w, Q_rej, m_a, LG, V_a, V_w,
    m_evap, f_drift, m_drift, COC, m_bd, m_mu,
    _names, _u
  };
}

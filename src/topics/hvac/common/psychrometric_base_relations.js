/**
 * src/topics/hvac/common/psychrometric_base_relations.js
 * Shared psychrometric relations. Saturation/dew-frost properties use the
 * phase-aware ASHRAE F17 Hyland-Wexler helper; algebraic Carrier/air-property
 * relations remain solver-capable where their formulas are explicitly valid.
 */

export const PSYCHROMETRIC_BASE_RELATIONS = Object.freeze([
  // 1. Phase-aware ASHRAE F17 forward saturation property.
  // The piecewise Hyland-Wexler evaluator is not an algebraic solver relation.
  {
    id: "eq_psat_db",
    name: "Phase-Aware Saturation Vapor Pressure at Dry-Bulb",
    canonicalTex: "P_{sat} = P_{ws}(T_{db})",
    classification: "empirical",
    requiredUnits: { P_sat: "kPa", t_db: "°C" },
    provenance: "ASHRAE Handbook—Fundamentals, Chapter 1, Hyland–Wexler saturation-pressure correlations; shared phase-aware helper in common/saturation_pressure.js."
  },

  // 2. Phase-aware ASHRAE F17 forward saturation property at wet-bulb.
  {
    id: "eq_pwb_wb",
    name: "Phase-Aware Saturation Vapor Pressure at Wet-Bulb",
    canonicalTex: "P_{wb} = P_{ws}(T_{wb})",
    classification: "empirical",
    requiredUnits: { P_wb: "kPa", t_wb: "°C" },
    provenance: "ASHRAE Handbook—Fundamentals, Chapter 1, Hyland–Wexler saturation-pressure correlations; shared phase-aware helper in common/saturation_pressure.js."
  },

  // 3. Bounded inverse of the same phase-aware property; returns dew or frost point.
  {
    id: "eq_pv_dp",
    name: "Dew/Frost Point from Water-Vapor Pressure",
    canonicalTex: "T_{dp/fp} = P_{ws}^{-1}(P_v)",
    classification: "empirical",
    requiredUnits: { P_v: "kPa", t_dp: "°C" },
    provenance: "ASHRAE Handbook—Fundamentals, Chapter 1, Hyland–Wexler saturation-pressure correlations; bounded inverse bisection in common/saturation_pressure.js."
  },

  // 4. Carrier's Equation for Actual Vapor Pressure
  {
    id: "eq_carrier_pv",
    name: "Carrier's Vapor Pressure Equation",
    canonicalTex: "P_v = P_{wb} - \\frac{P_t (t_{db} - t_{wb})}{T_{scale}}",
    baseFormula: "P_v = P_wb - (P_t * (t_db - t_wb)) / T_scale",
    nodes: ["P_v", "P_wb", "P_t", "t_db", "t_wb", "T_scale"],
    classification: "empirical", requiredUnits: { P_v: "kPa", P_wb: "kPa", P_t: "kPa", t_db: "°C", t_wb: "°C", T_scale: "ΔK" }
  },

  // 5. Humidity Ratio (Specific Humidity) - Pure Ratio Equation
  {
    id: "eq_humidity_ratio",
    name: "Humidity Ratio Definition",
    canonicalTex: "W = \\frac{0.622 P_v}{P_t - P_v}",
    baseFormula: "W = 0.622 * P_v / (P_t - P_v)",
    nodes: ["W", "P_v", "P_t"]
  },

  // 6. Relative Humidity - Pure Ratio Equation
  {
    id: "eq_relative_humidity",
    name: "Relative Humidity Definition",
    canonicalTex: "RH = \\frac{P_v}{P_{sat}}",
    baseFormula: "RH = P_v / P_sat",
    nodes: ["RH", "P_v", "P_sat"]
  },

  // 7. Enthalpy of Moist Air
  {
    id: "eq_air_enthalpy",
    name: "Moist Air Enthalpy",
    canonicalTex: "h = c_{pa}(t_{db}-T_{ref}) + W(h_{fg}+c_{pv}(t_{db}-T_{ref}))",
    baseFormula: "h = c_pa * (t_db - T_ref) + W * (h_fg + c_pv * (t_db - T_ref))",
    nodes: ["h", "c_pa", "t_db", "T_ref", "W", "h_fg", "c_pv"],
    classification: "empirical", requiredUnits: { h: "kJ/kg", c_pa: "kJ/kg-ΔK", t_db: "°C", T_ref: "°C", W: "dimless", h_fg: "kJ/kg", c_pv: "kJ/kg-ΔK" }
  },

  // 8. Dalton's Law of Partial Pressures - Direct Sum
  {
    id: "eq_dalton_pressure",
    name: "Dalton's Law of Partial Pressures",
    canonicalTex: "P_t = P_a + P_v",
    baseFormula: "P_t = P_a + P_v",
    nodes: ["P_t", "P_a", "P_v"]
  },

  // 9. Specific Volume of Moist Air
  {
    id: "eq_specific_volume",
    name: "Specific Volume of Dry Air",
    canonicalTex: "v = \\frac{R_{da} t_{db}}{P_t - P_v}",
    baseFormula: "v = R_da * t_db / (P_t - P_v)",
    nodes: ["v", "R_da", "t_db", "P_t", "P_v"],
    classification: "empirical", requiredUnits: { v: "m^3/kg", R_da: "kJ/kg-ΔK", t_db: "K", P_t: "kPa", P_v: "kPa" }
  },

  // 10. Sensible Heat Ratio (SHR) - Pure Ratio
  {
    id: "eq_shr",
    name: "Sensible Heat Ratio",
    canonicalTex: "\\text{SHR} = \\frac{Q_s}{Q_s + Q_l}",
    baseFormula: "SHR = Q_s / (Q_s + Q_l)",
    nodes: ["SHR", "Q_s", "Q_l"]
  },

  // 11. Total Heat Load - Direct Sum
  {
    id: "eq_total_heat",
    name: "Total Heat Load",
    canonicalTex: "Q_t = Q_s + Q_l",
    baseFormula: "Q_t = Q_s + Q_l",
    nodes: ["Q_t", "Q_s", "Q_l"]
  }
]);
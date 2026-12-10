/**
 * src/topics/hvac/common/psychrometric_base_relations.js
 * Universal psychrometric and air property relations (Sta. Maria / Carrier / Liley formulation).
 * Binds requiredUnits contracts to empirical formulas to lock physical unit scaling.
 */

export const PSYCHROMETRIC_BASE_RELATIONS = Object.freeze([
  // 1. Liley Saturation Pressure at Dry-Bulb Temp (Psat = L(tdb))
  {
    id: "eq_psat_db",
    name: "Saturation Vapor Pressure at Dry-Bulb",
    canonicalTex: "P_{sat} = P_{ref} e^{14.43509 - \\frac{T_L}{t_{db}}}",
    baseFormula: "P_sat = P_ref * exp(14.43509 - T_const / t_db)",
    nodes: ["P_sat", "P_ref", "T_const", "t_db"],
    classification: "empirical", requiredUnits: { P_sat: "kPa", P_ref: "kPa", T_const: "ΔK", t_db: "K" }
  },

  // 2. Liley Saturation Pressure at Wet-Bulb Temp (Pwb = L(twb))
  {
    id: "eq_pwb_wb",
    name: "Saturation Vapor Pressure at Wet-Bulb",
    canonicalTex: "P_{wb} = P_{ref} e^{14.43509 - \\frac{T_L}{t_{wb}}}",
    baseFormula: "P_wb = P_ref * exp(14.43509 - T_const / t_wb)",
    nodes: ["P_wb", "P_ref", "T_const", "t_wb"],
    classification: "empirical", requiredUnits: { P_wb: "kPa", P_ref: "kPa", T_const: "ΔK", t_wb: "K" }
  },

  // 3. Liley Saturation Pressure at Dew-Point Temp (Pv = L(tdp))
  {
    id: "eq_pv_dp",
    name: "Vapor Pressure from Dew Point (Liley)",
    canonicalTex: "P_v = P_{ref} e^{14.43509 - \\frac{T_L}{t_{dp}}}",
    baseFormula: "P_v = P_ref * exp(14.43509 - T_const / t_dp)",
    nodes: ["P_v", "P_ref", "T_const", "t_dp"],
    classification: "empirical", requiredUnits: { P_v: "kPa", P_ref: "kPa", T_const: "ΔK", t_dp: "K" }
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
    nodes: ["W", "P_v", "P_t"],
    constraints: [{ left: "P_v", operator: "<", rightVariable: "P_t" }]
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
    constraints: [{ left: "P_v", operator: "<", rightVariable: "P_t" }],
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
/**
 * src/topics/hvac/common/psychrometric_base_relations.js
 * Universal psychrometric and air property relations.
 * Production saturation and inverse properties use the shared phase-aware helper;
 * Liley equations remain only as historical, non-solver teaching references.
 */
export const PSYCHROMETRIC_BASE_RELATIONS = Object.freeze([
    // Historical Liley approximations are retained for reference only. They are not
    // production property relations and must never enter the solver graph.
    {
        id: "eq_psat_db",
        name: "Historical Liley Saturation Pressure at Dry-Bulb (0–38°C only)",
        canonicalTex: "P_{sat} = P_{ref} e^{14.43509 - \\frac{T_{const}}{t_{db}}}",
        kind: "empirical",
        classification: "historical",
        mastery: false,
        provenance: {
            source: "P. E. Liley (1980), Mechanical Engineering News 17(4), 19–20; cited by Balmer (2011), Modern Engineering Thermodynamics, Ch. 12, Problem 64.",
            validity: "0–38°C",
            status: "Historical teaching approximation only; excluded from production generator and solver."
        }
    },
    {
        id: "eq_pwb_wb",
        name: "Historical Liley Saturation Pressure at Wet-Bulb (0–38°C only)",
        canonicalTex: "P_{wb} = P_{ref} e^{14.43509 - \\frac{T_{const}}{t_{wb}}}",
        kind: "empirical",
        classification: "historical",
        mastery: false,
        provenance: {
            source: "P. E. Liley (1980), Mechanical Engineering News 17(4), 19–20; cited by Balmer (2011), Modern Engineering Thermodynamics, Ch. 12, Problem 64.",
            validity: "0–38°C",
            status: "Historical teaching approximation only; excluded from production generator and solver."
        }
    },
    {
        id: "eq_pv_dp",
        name: "Historical Liley Vapor Pressure from Dew Point (0–38°C only)",
        canonicalTex: "P_v = P_{ref} e^{14.43509 - \\frac{T_{const}}{t_{dp}}}",
        kind: "empirical",
        classification: "historical",
        mastery: false,
        provenance: {
            source: "P. E. Liley (1980), Mechanical Engineering News 17(4), 19–20; cited by Balmer (2011), Modern Engineering Thermodynamics, Ch. 12, Problem 64.",
            validity: "0–38°C",
            status: "Historical teaching approximation only; excluded from production generator and solver."
        }
    },
    // 4. Ventilated-psychrometer equation for actual vapor pressure (ASCE-EWRI coefficient)
    {
        id: "eq_carrier_pv",
        name: "Ventilated-Psychrometer Vapor Pressure Equation",
        canonicalTex: "P_v = P_{wb} - \\frac{P_t (t_{db} - t_{wb})}{T_{scale}}",
        baseFormula: "P_v = P_wb - (P_t * (t_db - t_wb)) / T_scale",
        nodes: ["P_v", "P_wb", "P_t", "t_db", "t_wb", "T_scale"],
        constraints: [{ left: "t_wb", operator: "<=", rightVariable: "t_db" }],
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

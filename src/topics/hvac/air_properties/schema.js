/**
 * src/topics/hvac/air_properties/schema.js
 * Scoped Psychrometric Air Properties Schema.
 */

import { HVAC_BASE_VARS } from "../common/hvac_base_schema.js";

export const AIR_PROPERTIES_VARS_DB = Object.freeze({
  "P_v":   HVAC_BASE_VARS.P_v,
  "P_sat": HVAC_BASE_VARS.P_sat,
  "P_wb":  HVAC_BASE_VARS.P_wb,
  "P_t":   HVAC_BASE_VARS.P_t,
  "P_a":   HVAC_BASE_VARS.P_a,
  // typical: problem-design ranges in the canonical unit (not textbook table values; review)
  "t_db":  { ...HVAC_BASE_VARS.t_db, typical: [28, 40] },
  "t_wb":  { ...HVAC_BASE_VARS.t_wb, name: "Idealized Ventilated-Psychrometer Wet-Bulb Reading", nameAliases: ["Idealized Ventilated-Psychrometer Wet-Bulb Reading", "Ventilated Psychrometer Wet-Bulb Reading"], aliases: ["Ventilated Psychrometer Wet-Bulb Reading", "Aspirated Psychrometer Wet-Bulb Reading"], typical: [18, 30] },
  "t_dp":  HVAC_BASE_VARS.t_dp,
  "W":     HVAC_BASE_VARS.W,
  "RH":    HVAC_BASE_VARS.RH,
  "h":     HVAC_BASE_VARS.h,
  "v":     HVAC_BASE_VARS.v,
  "SHR":   HVAC_BASE_VARS.SHR,
  "Q_s":   { ...HVAC_BASE_VARS.Q_s, typical: [15, 35] },
  "Q_l":   { ...HVAC_BASE_VARS.Q_l, typical: [5, 15] },
  "Q_t":   HVAC_BASE_VARS.Q_t,
  "P_ref": HVAC_BASE_VARS.P_ref,
  "T_const": HVAC_BASE_VARS.T_const,
  "T_scale": HVAC_BASE_VARS.T_scale,
  "c_pa": HVAC_BASE_VARS.c_pa,
  "c_pv": HVAC_BASE_VARS.c_pv,
  "h_fg": HVAC_BASE_VARS.h_fg,
  "R_da": HVAC_BASE_VARS.R_da,
  "T_ref": HVAC_BASE_VARS.T_ref
});

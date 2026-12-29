/**
 * Variables for separate feedwater and extraction-steam streams in a closed heater.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { PP_FLOW_ENERGY_VARS } from "@topics/powerplant_design/common/flow_energy_schema.js";
export const CLOSED_FEEDWATER_VARS_DB = Object.freeze({
    ...PP_FLOW_ENERGY_VARS,
    m_bleed: { name: "Extraction Steam Mass Flow Rate", symbol: "\\dot m_b", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    m_drain: { name: "Heater Drain Mass Flow Rate", symbol: "\\dot m_d", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    h_bleed: { name: "Extraction Steam Specific Enthalpy", symbol: "h_b", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    h_drain: { name: "Heater Drain Specific Enthalpy", symbol: "h_d", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    extraction_ratio: { name: "Extraction-to-Feedwater Flow Ratio", symbol: "y", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
});

/**
 * Variables for mixing extraction steam directly with feedwater.
 */
import { DIMENSIONS } from "../../../../../core/physics/dimensions.js";
export const OPEN_FEEDWATER_VARS_DB = Object.freeze({
    m_fw: { name: "Feedwater Inlet Mass Flow Rate", symbol: "\\dot m_{fw}", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    m_bleed: { name: "Extraction Steam Mass Flow Rate", symbol: "\\dot m_b", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    m_out: { name: "Mixed Outlet Mass Flow Rate", symbol: "\\dot m_{out}", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    h_fw_in: { name: "Feedwater Inlet Specific Enthalpy", symbol: "h_{fw,in}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    h_bleed: { name: "Extraction Steam Specific Enthalpy", symbol: "h_b", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    h_out: { name: "Heater Outlet Specific Enthalpy", symbol: "h_{out}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    y: { name: "Extraction Fraction per Unit Outlet Flow", symbol: "y", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
});

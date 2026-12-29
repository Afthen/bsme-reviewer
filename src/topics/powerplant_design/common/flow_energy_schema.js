/**
 * src/topics/powerplant_design/common/flow_energy_schema.js
 * Small variable contract for an enthalpy-rate change along a fluid stream.
 */
import { DIMENSIONS } from "../../../core/physics/dimensions.js";
export const PP_FLOW_ENERGY_VARS = Object.freeze({
    m_flow: { name: "Working-Fluid Mass Flow Rate", symbol: "\\dot m", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    h_in: { name: "Inlet Specific Enthalpy", symbol: "h_{in}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    h_out: { name: "Outlet Specific Enthalpy", symbol: "h_{out}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    Q_flow: { name: "Stream Enthalpy-Rate Increase", symbol: "\\dot Q", dimension: DIMENSIONS.POWER, unit: "kW" }
});

/**
 * Variables for buoyancy draft, flue-gas flow, and chimney pressure loss.
 */
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
export const CHIMNEY_VARS_DB = Object.freeze({
    h_chimney: { name: "Chimney Height", symbol: "H", dimension: DIMENSIONS.LENGTH, unit: "m" },
    d_chimney: { name: "Chimney Diameter", symbol: "D", dimension: DIMENSIONS.LENGTH, unit: "m" },
    L_chimney: { name: "Flow Length in Chimney", symbol: "L", dimension: DIMENSIONS.LENGTH, unit: "m" },
    P_atm: { name: "Atmospheric Absolute Pressure", symbol: "P_{atm}", dimension: DIMENSIONS.PRESSURE, unit: "Pa" },
    P_draft: { name: "Theoretical Chimney Draft Pressure", symbol: "P_{draft}", dimension: DIMENSIONS.PRESSURE, unit: "Pa" },
    P_loss: { name: "Chimney Flow Pressure Loss", symbol: "\\Delta P_{loss}", dimension: DIMENSIONS.PRESSURE, unit: "Pa" },
    P_available: { name: "Available Draft After Flow Loss", symbol: "P_{available}", dimension: DIMENSIONS.PRESSURE, unit: "Pa" },
    T_gas: { name: "Mean Flue-Gas Absolute Temperature", symbol: "T_g", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    T_air: { name: "Ambient Absolute Temperature", symbol: "T_a", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    R_g: { name: "Flue-Gas Specific Gas Constant", symbol: "R_g", dimension: DIMENSIONS.SPECIFIC_GAS_CONSTANT, unit: "J/(kg*ΔK)", isConstant: true },
    R_air: { name: "Air Specific Gas Constant", symbol: "R_a", dimension: DIMENSIONS.SPECIFIC_GAS_CONSTANT, unit: "J/(kg*ΔK)", isConstant: true },
    rho_gas: { name: "Flue-Gas Density", symbol: "\\rho_g", dimension: DIMENSIONS.DENSITY, unit: "kg/m^3" },
    rho_air: { name: "Ambient-Air Density", symbol: "\\rho_a", dimension: DIMENSIONS.DENSITY, unit: "kg/m^3" },
    g: { name: "Acceleration Due to Gravity", symbol: "g", dimension: DIMENSIONS.ACCELERATION, unit: "m/s^2", isConstant: true },
    m_gas: { name: "Flue-Gas Mass Flow Rate", symbol: "\\dot m_g", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    A_chimney: { name: "Chimney Cross-Sectional Area", symbol: "A", dimension: DIMENSIONS.AREA, unit: "m^2" },
    V_gas: { name: "Mean Flue-Gas Velocity", symbol: "V_g", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    f: { name: "Darcy Friction Factor", symbol: "f", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    K_total: { name: "Combined Minor-Loss Coefficient", symbol: "K", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
});

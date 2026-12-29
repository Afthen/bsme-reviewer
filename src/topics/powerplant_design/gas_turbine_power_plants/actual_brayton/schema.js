/**
 * State and performance variables for an actual air-standard Brayton cycle.
 */
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
export const ACTUAL_BRAYTON_VARS_DB = Object.freeze({
    P_1: { name: "Compressor Inlet Absolute Pressure", symbol: "P_1", dimension: DIMENSIONS.PRESSURE, unit: "kPa" },
    P_2: { name: "Compressor Exit Absolute Pressure", symbol: "P_2", dimension: DIMENSIONS.PRESSURE, unit: "kPa" },
    P_3: { name: "Combustor Exit Absolute Pressure", symbol: "P_3", dimension: DIMENSIONS.PRESSURE, unit: "kPa" },
    P_4: { name: "Turbine Exit Absolute Pressure", symbol: "P_4", dimension: DIMENSIONS.PRESSURE, unit: "kPa" },
    r_p: { name: "Compressor Pressure Ratio", symbol: "r_p", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    dp_burner: { name: "Combustor Pressure-Loss Fraction", symbol: "\\Delta p_b", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    T_1: { name: "Compressor Inlet Temperature", symbol: "T_1", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    T_2s: { name: "Isentropic Compressor Exit Temperature", symbol: "T_{2s}", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    T_2a: { name: "Actual Compressor Exit Temperature", symbol: "T_{2a}", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    T_3: { name: "Turbine Inlet Temperature", symbol: "T_3", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    T_4s: { name: "Isentropic Turbine Exit Temperature", symbol: "T_{4s}", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    T_4a: { name: "Actual Turbine Exit Temperature", symbol: "T_{4a}", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    gamma: { name: "Specific Heat Ratio of Air", symbol: "\\gamma", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", isConstant: true },
    c_p: { name: "Specific Heat Capacity of Air", symbol: "c_p", dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY, unit: "kJ/(kg*ΔK)", isConstant: true },
    eta_c: { name: "Compressor Isentropic Efficiency", symbol: "\\eta_c", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    eta_t: { name: "Turbine Isentropic Efficiency", symbol: "\\eta_t", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    m_dot: { name: "Air Mass Flow Rate", symbol: "\\dot m", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    w_c: { name: "Actual Compressor Specific Work Input", symbol: "w_c", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    w_t: { name: "Actual Turbine Specific Work Output", symbol: "w_t", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    w_net: { name: "Actual Net Specific Work", symbol: "w_{net}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    q_in: { name: "Specific Heat Addition", symbol: "q_{in}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    q_out: { name: "Specific Heat Rejection", symbol: "q_{out}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    eta_th: { name: "Actual Thermal Efficiency", symbol: "\\eta_{th}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    back_work_ratio: { name: "Back-Work Ratio", symbol: "BWR", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    P_net: { name: "Actual Net Power Output", symbol: "\\dot W_{net}", dimension: DIMENSIONS.POWER, unit: "kW" }
});

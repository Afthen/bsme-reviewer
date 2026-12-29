/**
 * State and performance variables for a constant-specific-heat ideal Brayton cycle.
 */
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
export const IDEAL_BRAYTON_VARS_DB = Object.freeze({
    P_1: { name: "Compressor Inlet Absolute Pressure", symbol: "P_1", dimension: DIMENSIONS.PRESSURE, unit: "kPa" },
    P_2: { name: "Compressor Exit Absolute Pressure", symbol: "P_2", dimension: DIMENSIONS.PRESSURE, unit: "kPa" },
    P_3: { name: "Turbine Inlet Absolute Pressure", symbol: "P_3", dimension: DIMENSIONS.PRESSURE, unit: "kPa" },
    P_4: { name: "Turbine Exit Absolute Pressure", symbol: "P_4", dimension: DIMENSIONS.PRESSURE, unit: "kPa" },
    r_p: { name: "Cycle Pressure Ratio", symbol: "r_p", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    T_1: { name: "Compressor Inlet Temperature", symbol: "T_1", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    T_2: { name: "Compressor Exit Temperature", symbol: "T_2", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    T_3: { name: "Turbine Inlet Temperature", symbol: "T_3", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    T_4: { name: "Turbine Exit Temperature", symbol: "T_4", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    gamma: { name: "Specific Heat Ratio of Air", symbol: "\\gamma", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", isConstant: true },
    c_p: { name: "Specific Heat Capacity of Air", symbol: "c_p", dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY, unit: "kJ/(kg*ΔK)", isConstant: true },
    m_dot: { name: "Air Mass Flow Rate", symbol: "\\dot m", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    w_c: { name: "Compressor Specific Work Input", symbol: "w_c", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    w_t: { name: "Turbine Specific Work Output", symbol: "w_t", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    w_net: { name: "Net Specific Work", symbol: "w_{net}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    q_in: { name: "Specific Heat Added", symbol: "q_{in}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    q_out: { name: "Specific Heat Rejected", symbol: "q_{out}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    eta_th: { name: "Thermal Efficiency", symbol: "\\eta_{th}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    P_net: { name: "Net Cycle Power Output", symbol: "\\dot W_{net}", dimension: DIMENSIONS.POWER, unit: "kW" }
});

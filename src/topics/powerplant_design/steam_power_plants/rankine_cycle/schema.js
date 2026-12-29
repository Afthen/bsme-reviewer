/**
 * Ideal simple Rankine cycle variables.
 * All values are canonical SI internally; display conversion is projected later.
 */
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
const pressure = (unit) => ({
    dimension: DIMENSIONS.PRESSURE,
    unit,
});
const temperature = (unit) => ({
    dimension: DIMENSIONS.TEMPERATURE,
    unit,
});
const specificEnergy = (unit) => ({
    dimension: DIMENSIONS.SPECIFIC_ENERGY,
    unit,
});
const specificEntropy = (unit) => ({
    dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY,
    unit,
});
const dimensionless = {
    dimension: DIMENSIONS.DIMENSIONLESS,
    unit: "dimless"
};
export const RANKINE_CYCLE_VARS_DB = Object.freeze({
    p_cond: {
        name: "Condenser Pressure",
        symbol: "p_{cond}",
        ...pressure("MPa"),
        domain: { min: 0.001, max: 0.02 }
    },
    p_boiler: {
        name: "Boiler Pressure",
        symbol: "p_{boiler}",
        ...pressure("MPa"),
        domain: { min: 2, max: 10 }
    },
    T3: {
        name: "Boiler Outlet Temperature",
        symbol: "T_3",
        ...temperature("K"),
        domain: { min: 673.15, max: 773.15 }
    },
    T1: { name: "Condenser Outlet Temperature", symbol: "T_1", ...temperature("K") },
    T2: { name: "Pump Outlet Temperature", symbol: "T_2", ...temperature("K") },
    T4: { name: "Turbine Outlet Temperature", symbol: "T_4", ...temperature("K") },
    h1: { name: "Condenser Outlet Enthalpy", symbol: "h_1", ...specificEnergy("kJ/kg") },
    h2: { name: "Pump Outlet Enthalpy", symbol: "h_2", ...specificEnergy("kJ/kg") },
    h3: { name: "Boiler Outlet Enthalpy", symbol: "h_3", ...specificEnergy("kJ/kg") },
    h4: { name: "Turbine Outlet Enthalpy", symbol: "h_4", ...specificEnergy("kJ/kg") },
    s1: { name: "Condenser Outlet Entropy", symbol: "s_1", ...specificEntropy("kJ/(kg*ΔK)") },
    s2: { name: "Pump Outlet Entropy", symbol: "s_2", ...specificEntropy("kJ/(kg*ΔK)") },
    s3: { name: "Boiler Outlet Entropy", symbol: "s_3", ...specificEntropy("kJ/(kg*ΔK)") },
    s4: { name: "Turbine Outlet Entropy", symbol: "s_4", ...specificEntropy("kJ/(kg*ΔK)") },
    x1: {
        name: "Condenser Outlet Vapor Quality",
        symbol: "x_1",
        ...dimensionless,
        domain: { min: 0, max: 1 }
    },
    x4: {
        name: "Turbine Exhaust Vapor Quality",
        symbol: "x_4",
        ...dimensionless,
        domain: { min: 0, max: 1 }
    },
    w_pump: { name: "Specific Pump Work Input", symbol: "w_p", ...specificEnergy("kJ/kg") },
    q_boiler: { name: "Specific Boiler Heat Input", symbol: "q_{in}", ...specificEnergy("kJ/kg") },
    w_turbine: { name: "Specific Turbine Work Output", symbol: "w_t", ...specificEnergy("kJ/kg") },
    q_condenser: { name: "Specific Condenser Heat Rejection", symbol: "q_{out}", ...specificEnergy("kJ/kg") },
    w_net: { name: "Specific Net Cycle Work", symbol: "w_{net}", ...specificEnergy("kJ/kg") },
    eta_p_is: { name: "Ideal Pump Isentropic Efficiency", symbol: "\\eta_{p,is}", ...dimensionless },
    eta_t_is: { name: "Ideal Turbine Isentropic Efficiency", symbol: "\\eta_{t,is}", ...dimensionless },
    eta_th: { name: "Ideal Rankine Cycle Thermal Efficiency", symbol: "\\eta_{th}", ...dimensionless }
});

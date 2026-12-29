/**
 * Variables for the stated plant boundary: gross electricity, auxiliary use, and heat exits.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { POWERPLANT_BASE_VARS } from "@topics/powerplant_design/common/powerplant_base_schema.js";
export const POWERPLANT_ENERGY_BALANCE_VARS_DB = Object.freeze({
    m_f: POWERPLANT_BASE_VARS.m_f,
    HV: POWERPLANT_BASE_VARS.HV,
    Q_f: POWERPLANT_BASE_VARS.Q_f,
    P_gross: { name: "Gross Generator Power", symbol: "\\dot W_{gross}", dimension: DIMENSIONS.POWER, unit: "kW" },
    P_aux: { name: "Auxiliary Power Consumption", symbol: "\\dot W_{aux}", dimension: DIMENSIONS.POWER, unit: "kW" },
    P_net: { name: "Net Plant Power", symbol: "\\dot W_{net}", dimension: DIMENSIONS.POWER, unit: "kW" },
    Q_cond: { name: "Condenser Heat-Rejection Rate", symbol: "\\dot Q_{cond}", dimension: DIMENSIONS.POWER, unit: "kW" },
    Q_stack: { name: "Stack Heat-Loss Rate", symbol: "\\dot Q_{stack}", dimension: DIMENSIONS.POWER, unit: "kW" },
    Q_other: { name: "Other Heat and Unaccounted Losses", symbol: "\\dot Q_{other}", dimension: DIMENSIONS.POWER, unit: "kW" },
    eta_gross: { name: "Gross Plant Thermal Efficiency", symbol: "\\eta_{gross}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    eta_net: { name: "Net Plant Thermal Efficiency", symbol: "\\eta_{net}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
});

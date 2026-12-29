/**
 * Variables for boiler steam output, equivalent evaporation, and fuel efficiency.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { POWERPLANT_BASE_VARS } from "@topics/powerplant_design/common/powerplant_base_schema.js";
import { PP_FLOW_ENERGY_VARS } from "@topics/powerplant_design/common/flow_energy_schema.js";
export const BOILER_VARS_DB = Object.freeze({
    ...PP_FLOW_ENERGY_VARS,
    m_f: POWERPLANT_BASE_VARS.m_f,
    HV: POWERPLANT_BASE_VARS.HV,
    Q_f: POWERPLANT_BASE_VARS.Q_f,
    h_fg_ref: { name: "Reference Latent Heat of Vaporization", symbol: "h_{fg,ref}", dimension: DIMENSIONS.SPECIFIC_ENERGY, unit: "kJ/kg" },
    FEE: { name: "Factor of Equivalent Evaporation", symbol: "FEE", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    E_eq: { name: "Equivalent Evaporation Rate", symbol: "\\dot m_{eq}", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    eta_B: { name: "Boiler Thermal Efficiency", symbol: "\\eta_B", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    BHP_boiler: { name: "Boiler Horsepower", symbol: "BHP", dimension: DIMENSIONS.POWER, unit: "boiler_hp" }
});

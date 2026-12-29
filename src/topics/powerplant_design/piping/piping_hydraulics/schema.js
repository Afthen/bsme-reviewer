import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
export const PIPING_HYDRAULICS_VARS_DB = Object.freeze({
    D: { name: "Pipe Internal Diameter", symbol: "D", dimension: DIMENSIONS.LENGTH, unit: "m", typical: [0.15, 0.25], domain: { min: 0.1, max: 0.6 } },
    L: { name: "Straight Pipe Length", symbol: "L", dimension: DIMENSIONS.LENGTH, unit: "m", typical: [150, 500], domain: { min: 50, max: 1000 } },
    Q: { name: "Volumetric Flow Rate", symbol: "Q", dimension: DIMENSIONS.VOLUME_FLOW, unit: "m^3/s", typical: [0.03, 0.07], domain: { min: 0.005, max: 0.2 } },
    A: { name: "Internal Flow Area", symbol: "A", dimension: DIMENSIONS.AREA, unit: "m^2", goalEligibility: "never" },
    V: { name: "Mean Pipe Velocity", symbol: "V", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    rho: { name: "Fluid Density", symbol: "\\rho", dimension: DIMENSIONS.DENSITY, unit: "kg/m^3", goalEligibility: "never" },
    mu: { name: "Dynamic Viscosity", symbol: "\\mu", dimension: DIMENSIONS.DYNAMIC_VISCOSITY, unit: "Pa*s", goalEligibility: "never" },
    Re: { name: "Reynolds Number", symbol: "Re", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    roughness: { name: "Absolute Pipe Roughness", symbol: "\\epsilon", dimension: DIMENSIONS.LENGTH, unit: "m", goalEligibility: "never" },
    f_D: { name: "Darcy Friction Factor", symbol: "f_D", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", goalEligibility: "never" },
    K_total: { name: "Combined Minor-Loss Coefficient", symbol: "K", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", typical: [2, 10] },
    g: { name: "Gravitational Acceleration", symbol: "g", dimension: DIMENSIONS.ACCELERATION, unit: "m/s^2", isConstant: true, goalEligibility: "never" },
    h_f: { name: "Darcy-Weisbach Major Head Loss", symbol: "h_f", dimension: DIMENSIONS.LENGTH, unit: "m" },
    h_m: { name: "Combined Minor Head Loss", symbol: "h_m", dimension: DIMENSIONS.LENGTH, unit: "m" },
    H_total: { name: "Total Hydraulic Head Loss", symbol: "H_L", dimension: DIMENSIONS.LENGTH, unit: "m" },
    eta_p: { name: "Pump Efficiency", symbol: "\\eta_p", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", typical: [0.65, 0.85], domain: { min: 0.5, max: 0.95 } },
    P_pump: { name: "Required Pump Input Power", symbol: "P_{pump}", dimension: DIMENSIONS.POWER, unit: "W" }
});

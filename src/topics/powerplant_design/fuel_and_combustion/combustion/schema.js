/**
 * Variables for C-H-O-S fuel stoichiometry and dry combustion products.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { POWERPLANT_BASE_VARS } from "@topics/powerplant_design/common/powerplant_base_schema.js";
const MOLAR_FLOW = DIMENSIONS.MOLAR_FLOW;
const MOLAR_MASS = DIMENSIONS.MOLAR_MASS;
const DIMLESS = DIMENSIONS.DIMENSIONLESS;
const combustionVariables = {
    n_fuel: { name: "Fuel Molar Flow Rate", symbol: "\\dot n_f", dimension: MOLAR_FLOW, unit: "kmol/s" },
    x_C: { name: "Carbon Atoms per Fuel Molecule", symbol: "x_C", dimension: DIMLESS, unit: "dimless", goalEligibility: "never" },
    x_H: { name: "Hydrogen Atoms per Fuel Molecule", symbol: "x_H", dimension: DIMLESS, unit: "dimless", goalEligibility: "never" },
    x_O: { name: "Oxygen Atoms per Fuel Molecule", symbol: "x_O", dimension: DIMLESS, unit: "dimless", goalEligibility: "never" },
    x_S: { name: "Sulfur Atoms per Fuel Molecule", symbol: "x_S", dimension: DIMLESS, unit: "dimless", goalEligibility: "never" },
    M_C: { name: "Atomic Molar Mass of Carbon", symbol: "M_C", dimension: MOLAR_MASS, unit: "kg/kmol", isConstant: true, constantClass: "reference_property", goalEligibility: "sampled-only" },
    M_H: { name: "Atomic Molar Mass of Hydrogen", symbol: "M_H", dimension: MOLAR_MASS, unit: "kg/kmol", isConstant: true, constantClass: "reference_property", goalEligibility: "sampled-only" },
    M_O: { name: "Atomic Molar Mass of Oxygen", symbol: "M_O", dimension: MOLAR_MASS, unit: "kg/kmol", isConstant: true, constantClass: "reference_property", goalEligibility: "sampled-only" },
    M_S: { name: "Atomic Molar Mass of Sulfur", symbol: "M_S", dimension: MOLAR_MASS, unit: "kg/kmol", isConstant: true, constantClass: "reference_property", goalEligibility: "sampled-only" },
    M_O2: { name: "Molar Mass of Oxygen", symbol: "M_{O2}", dimension: MOLAR_MASS, unit: "kg/kmol", isConstant: true, constantClass: "reference_property", goalEligibility: "sampled-only" },
    M_N2: { name: "Molar Mass of Nitrogen", symbol: "M_{N2}", dimension: MOLAR_MASS, unit: "kg/kmol", isConstant: true, constantClass: "reference_property", goalEligibility: "sampled-only" },
    M_fuel: { name: "Fuel Molar Mass", symbol: "M_f", dimension: MOLAR_MASS, unit: "kg/kmol" },
    r_N2_O2: { name: "Dry-Air Nitrogen-to-Oxygen Molar Ratio", symbol: "r_{N2/O2}", dimension: DIMLESS, unit: "dimless", isConstant: true },
    lambda: { name: "Excess-Air Factor", symbol: "\\lambda", dimension: DIMLESS, unit: "dimless" },
    n_O2_st: { name: "Stoichiometric Oxygen Flow", symbol: "\\dot n_{O2,st}", dimension: MOLAR_FLOW, unit: "kmol/s" },
    O2_demand_factor: { name: "Stoichiometric Oxygen Demand per Mole of Fuel", symbol: "a_{O2}", dimension: DIMLESS, unit: "dimless", goalEligibility: "never" },
    n_O2_act: { name: "Actual Oxygen Supply", symbol: "\\dot n_{O2,act}", dimension: MOLAR_FLOW, unit: "kmol/s" },
    n_N2_st: { name: "Stoichiometric Nitrogen Supplied with Air", symbol: "\\dot n_{N2,st}", dimension: MOLAR_FLOW, unit: "kmol/s" },
    n_N2_act: { name: "Nitrogen Supplied with Air", symbol: "\\dot n_{N2}", dimension: MOLAR_FLOW, unit: "kmol/s" },
    n_CO2: { name: "Carbon Dioxide Product Flow", symbol: "\\dot n_{CO2}", dimension: MOLAR_FLOW, unit: "kmol/s" },
    n_H2O: { name: "Water Vapor Product Flow", symbol: "\\dot n_{H2O}", dimension: MOLAR_FLOW, unit: "kmol/s" },
    n_SO2: { name: "Sulfur Dioxide Product Flow", symbol: "\\dot n_{SO2}", dimension: MOLAR_FLOW, unit: "kmol/s" },
    n_O2_ex: { name: "Excess Oxygen in Products", symbol: "\\dot n_{O2,ex}", dimension: MOLAR_FLOW, unit: "kmol/s" },
    n_dry: { name: "Total Dry Product Molar Flow", symbol: "\\dot n_{dry}", dimension: MOLAR_FLOW, unit: "kmol/s" },
    n_wet: { name: "Total Wet Product Molar Flow", symbol: "\\dot n_{wet}", dimension: MOLAR_FLOW, unit: "kmol/s" },
    y_CO2_wet: { name: "Wet Carbon Dioxide Mole Fraction", symbol: "y_{CO2,wet}", dimension: DIMLESS, unit: "dimless" },
    y_H2O_wet: { name: "Wet Water Vapor Mole Fraction", symbol: "y_{H2O,wet}", dimension: DIMLESS, unit: "dimless" },
    y_O2_wet: { name: "Wet Oxygen Mole Fraction", symbol: "y_{O2,wet}", dimension: DIMLESS, unit: "dimless" },
    y_N2_wet: { name: "Wet Nitrogen Mole Fraction", symbol: "y_{N2,wet}", dimension: DIMLESS, unit: "dimless" },
    y_SO2_wet: { name: "Wet Sulfur Dioxide Mole Fraction", symbol: "y_{SO2,wet}", dimension: DIMLESS, unit: "dimless" },
    y_CO2_dry: { name: "Dry Carbon Dioxide Mole Fraction", symbol: "y_{CO2,dry}", dimension: DIMLESS, unit: "dimless" },
    y_O2_dry: { name: "Dry Oxygen Mole Fraction", symbol: "y_{O2,dry}", dimension: DIMLESS, unit: "dimless" },
    y_N2_dry: { name: "Dry Nitrogen Mole Fraction", symbol: "y_{N2,dry}", dimension: DIMLESS, unit: "dimless" },
    y_SO2_dry: { name: "Dry Sulfur Dioxide Mole Fraction", symbol: "y_{SO2,dry}", dimension: DIMLESS, unit: "dimless" },
    m_air_st: { name: "Stoichiometric Combustion Air Mass Flow Rate", symbol: "\\dot m_{a,st}", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    m_air: { name: "Actual Combustion Air Mass Flow Rate", symbol: "\\dot m_a", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    AFR_st: { name: "Stoichiometric Mass Air-Fuel Ratio", symbol: "AFR_{st}", dimension: DIMLESS, unit: "dimless" },
    AFR: { name: "Actual Mass Air-Fuel Ratio", symbol: "AFR", dimension: DIMLESS, unit: "dimless" },
    excess_air_ratio: { name: "Excess-Air Ratio Above Stoichiometric", symbol: "e_a", dimension: DIMLESS, unit: "dimless" },
    m_f: POWERPLANT_BASE_VARS.m_f,
    HV: POWERPLANT_BASE_VARS.HV,
    Q_f: POWERPLANT_BASE_VARS.Q_f
};
// Every field belongs to the same conservation-coupled scenario. Independent
// neatification can break the C-H-O-S balances even when each value is valid.
export const COMBUSTION_VARS_DB = Object.freeze(Object.fromEntries(Object.entries(combustionVariables).map(([key, meta]) => [key, Object.freeze({ ...meta, snap: false })])));

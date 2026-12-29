/**
 * Canonical equations for complete C-H-O-S combustion in dry air.
 * Molar product rates retain their amount-of-substance dimension.
 */
import { defineRelation } from "../../../../core/knowledge/relation_builder.js";
import { defineEquation } from "../../../../core/knowledge/equation.js";
import { PP_FUEL_ENERGY_RATE } from "../../common/physical_relations.js";
export const COMBUSTION_RELATIONS = Object.freeze([
    defineRelation({
        id: "eq_combustion_fuel_molar_mass",
        name: "Fuel Molar Mass from Elemental Composition",
        kind: "definition",
        canonicalTex: "M_f=M_Cx_C+M_Hx_H+M_Ox_O+M_Sx_S",
        formula: "M_fuel = M_C * x_C + M_H * x_H + M_O * x_O + M_S * x_S"
    }),
    defineRelation({
        id: "eq_combustion_fuel_mass_flow",
        name: "Fuel Mass Flow from Molar Flow",
        canonicalTex: "\\dot m_f=\\dot n_fM_f",
        formula: "m_f = n_fuel * M_fuel",
        derivation: {
            title: "Convert the fuel molar flow to mass flow",
            nodes: [
                { id: "molar_mass", equationId: "eq_combustion_fuel_molar_mass" },
                { id: "mass_flow", equationId: "eq_combustion_fuel_mass_flow" }
            ],
            edges: [{ from: "molar_mass", to: "mass_flow", operation: "multiply by fuel molar flow" }]
        }
    }),
    defineEquation({
        id: "eq_combustion_oxygen_demand_factor",
        name: "Stoichiometric Oxygen Demand per Mole of Fuel",
        kind: "definition",
        mastery: false,
        canonicalTex: "a_{O2}=x_C+\\frac{x_H}{4}-\\frac{x_O}{2}+x_S",
        provenance: "Elemental atom balance for complete C-H-O-S combustion"
    }),
    defineRelation({
        id: "eq_combustion_stoich_oxygen",
        name: "Stoichiometric Oxygen Requirement",
        canonicalTex: "\\dot n_{O2,st}=\\dot n_f a_{O2}",
        formula: "n_O2_st = n_fuel * O2_demand_factor",
        derivation: {
            title: "Scale the elemental stoichiometric oxygen demand by fuel molar flow",
            nodes: [
                { id: "composition", equationId: "eq_combustion_oxygen_demand_factor" },
                { id: "oxygen_flow", equationId: "eq_combustion_stoich_oxygen" }
            ],
            edges: [{ from: "composition", to: "oxygen_flow", operation: "multiply by fuel molar flow" }]
        }
    }),
    defineRelation({
        id: "eq_combustion_actual_oxygen",
        name: "Actual Oxygen Supply",
        canonicalTex: "\\dot n_{O2,act}=\\lambda\\dot n_{O2,st}",
        formula: "n_O2_act = lambda * n_O2_st"
    }),
    defineRelation({
        id: "eq_combustion_nitrogen_stoich",
        name: "Stoichiometric Nitrogen Supplied with Air",
        canonicalTex: "\\dot n_{N2,st}=r_{N2/O2}\\dot n_{O2,st}",
        formula: "n_N2_st = r_N2_O2 * n_O2_st"
    }),
    defineRelation({
        id: "eq_combustion_nitrogen_air",
        name: "Nitrogen Supplied with Combustion Air",
        canonicalTex: "\\dot n_{N2}=r_{N2/O2}\\dot n_{O2,act}",
        formula: "n_N2_act = r_N2_O2 * n_O2_act"
    }),
    defineRelation({
        id: "eq_combustion_carbon_dioxide",
        name: "Carbon Dioxide Product Balance",
        canonicalTex: "\\dot n_{CO2}=x_C\\dot n_f",
        formula: "n_CO2 = x_C * n_fuel"
    }),
    defineRelation({
        id: "eq_combustion_water",
        name: "Water Vapor Product Balance",
        canonicalTex: "\\dot n_{H2O}=\\frac{x_H}{2}\\dot n_f",
        formula: "n_H2O = (x_H / 2) * n_fuel"
    }),
    defineRelation({
        id: "eq_combustion_sulfur_dioxide",
        name: "Sulfur Dioxide Product Balance",
        canonicalTex: "\\dot n_{SO2}=x_S\\dot n_f",
        formula: "n_SO2 = x_S * n_fuel"
    }),
    defineRelation({
        id: "eq_combustion_excess_oxygen",
        name: "Unreacted Oxygen in Products",
        canonicalTex: "\\dot n_{O2,ex}=\\dot n_{O2,act}-\\dot n_{O2,st}",
        formula: "n_O2_ex = n_O2_act - n_O2_st"
    }),
    defineRelation({
        id: "eq_combustion_dry_products",
        name: "Total Dry Combustion Products",
        canonicalTex: "\\dot n_{dry}=\\dot n_{CO2}+\\dot n_{SO2}+\\dot n_{O2,ex}+\\dot n_{N2}",
        formula: "n_dry = n_CO2 + n_SO2 + n_O2_ex + n_N2_act",
        derivation: {
            title: "Sum the dry combustion-product species",
            nodes: [
                { id: "carbon", equationId: "eq_combustion_carbon_dioxide" },
                { id: "sulfur", equationId: "eq_combustion_sulfur_dioxide" },
                { id: "oxygen", equationId: "eq_combustion_excess_oxygen" },
                { id: "nitrogen", equationId: "eq_combustion_nitrogen_air" },
                { id: "dry_total", equationId: "eq_combustion_dry_products" }
            ],
            edges: [
                { from: "carbon", to: "dry_total", operation: "sum dry species" },
                { from: "sulfur", to: "dry_total", operation: "sum dry species" },
                { from: "oxygen", to: "dry_total", operation: "sum dry species" },
                { from: "nitrogen", to: "dry_total", operation: "sum dry species" }
            ]
        }
    }),
    defineRelation({ id: "eq_combustion_dry_co2_fraction", name: "Dry Carbon Dioxide Mole Fraction", canonicalTex: "y_{CO2,dry}=\\frac{\\dot n_{CO2}}{\\dot n_{dry}}", formula: "y_CO2_dry = n_CO2 / n_dry" }),
    defineRelation({ id: "eq_combustion_dry_o2_fraction", name: "Dry Oxygen Mole Fraction", canonicalTex: "y_{O2,dry}=\\frac{\\dot n_{O2,ex}}{\\dot n_{dry}}", formula: "y_O2_dry = n_O2_ex / n_dry" }),
    defineRelation({ id: "eq_combustion_dry_n2_fraction", name: "Dry Nitrogen Mole Fraction", canonicalTex: "y_{N2,dry}=\\frac{\\dot n_{N2}}{\\dot n_{dry}}", formula: "y_N2_dry = n_N2_act / n_dry" }),
    defineRelation({ id: "eq_combustion_dry_so2_fraction", name: "Dry Sulfur Dioxide Mole Fraction", canonicalTex: "y_{SO2,dry}=\\frac{\\dot n_{SO2}}{\\dot n_{dry}}", formula: "y_SO2_dry = n_SO2 / n_dry" }),
    defineRelation({
        id: "eq_combustion_wet_products",
        name: "Total Wet Combustion Products",
        canonicalTex: "\\dot n_{wet}=\\dot n_{dry}+\\dot n_{H2O}",
        formula: "n_wet = n_dry + n_H2O"
    }),
    defineRelation({ id: "eq_combustion_wet_co2_fraction", name: "Wet Carbon Dioxide Mole Fraction", canonicalTex: "y_{CO2,wet}=\\frac{\\dot n_{CO2}}{\\dot n_{wet}}", formula: "y_CO2_wet = n_CO2 / n_wet" }),
    defineRelation({ id: "eq_combustion_wet_h2o_fraction", name: "Wet Water Vapor Mole Fraction", canonicalTex: "y_{H2O,wet}=\\frac{\\dot n_{H2O}}{\\dot n_{wet}}", formula: "y_H2O_wet = n_H2O / n_wet" }),
    defineRelation({ id: "eq_combustion_wet_o2_fraction", name: "Wet Oxygen Mole Fraction", canonicalTex: "y_{O2,wet}=\\frac{\\dot n_{O2,ex}}{\\dot n_{wet}}", formula: "y_O2_wet = n_O2_ex / n_wet" }),
    defineRelation({ id: "eq_combustion_wet_n2_fraction", name: "Wet Nitrogen Mole Fraction", canonicalTex: "y_{N2,wet}=\\frac{\\dot n_{N2}}{\\dot n_{wet}}", formula: "y_N2_wet = n_N2_act / n_wet" }),
    defineRelation({ id: "eq_combustion_wet_so2_fraction", name: "Wet Sulfur Dioxide Mole Fraction", canonicalTex: "y_{SO2,wet}=\\frac{\\dot n_{SO2}}{\\dot n_{wet}}", formula: "y_SO2_wet = n_SO2 / n_wet" }),
    defineRelation({
        id: "eq_combustion_stoich_air_mass",
        name: "Stoichiometric Combustion Air Mass Flow",
        canonicalTex: "\\dot m_{a,st}=\\dot n_{O2,st}M_{O2}+\\dot n_{N2,st}M_{N2}",
        formula: "m_air_st = n_O2_st * M_O2 + n_N2_st * M_N2"
    }),
    defineRelation({
        id: "eq_combustion_air_mass",
        name: "Combustion Air Mass Flow",
        canonicalTex: "\\dot m_a=\\dot n_{O2,act}M_{O2}+\\dot n_{N2}M_{N2}",
        formula: "m_air = n_O2_act * M_O2 + n_N2_act * M_N2"
    }),
    defineRelation({
        id: "eq_combustion_stoich_air_fuel_ratio",
        name: "Stoichiometric Mass Air-Fuel Ratio",
        canonicalTex: "AFR_{st}=\\frac{\\dot m_{a,st}}{\\dot m_f}",
        formula: "AFR_st = m_air_st / m_f"
    }),
    defineRelation({
        id: "eq_combustion_excess_air_ratio",
        name: "Excess-Air Ratio Above Stoichiometric",
        canonicalTex: "e_a=\\lambda-1",
        formula: "excess_air_ratio = lambda - 1"
    }),
    defineRelation({
        id: "eq_combustion_air_fuel_ratio",
        name: "Mass Air-Fuel Ratio",
        canonicalTex: "AFR=\\frac{\\dot m_a}{\\dot m_f}",
        formula: "AFR = m_air / m_f",
        derivation: {
            title: "Relate the calculated air and fuel mass flows",
            nodes: [
                { id: "air", equationId: "eq_combustion_air_mass" },
                { id: "fuel", equationId: "eq_combustion_fuel_mass_flow" },
                { id: "ratio", equationId: "eq_combustion_air_fuel_ratio" }
            ],
            edges: [
                { from: "air", to: "ratio", operation: "divide air mass flow by fuel mass flow" },
                { from: "fuel", to: "ratio", operation: "use fuel mass flow denominator" }
            ]
        }
    }),
    PP_FUEL_ENERGY_RATE
]);

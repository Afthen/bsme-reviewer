/**
 * Chimney buoyancy, gas density, continuity, and flow-loss equations.
 * Absolute gas temperatures are pinned to K (SI) or °R (US); Celsius is not
 * a valid ideal-gas state-temperature frame for these equations.
 */
import { defineRelation, systemUnitVariants } from "../../../../core/knowledge/relation_builder.js";
export const CHIMNEY_RELATIONS = Object.freeze([
    defineRelation({
        id: "eq_chimney_gas_density",
        name: "Flue-Gas Density",
        canonicalTex: "\\rho_g=\\frac{P_{atm}}{R_gT_g}",
        formula: "rho_gas = P_atm / (R_g * T_gas)",
        ...systemUnitVariants("rho_gas = P_atm / (R_g * T_gas)", { P_atm: "Pa", R_g: "J/(kg*ΔK)", T_gas: "K", rho_gas: "kg/m^3" }, { P_atm: "psf", R_g: "ft^2/(s^2*Δ°R)", T_gas: "°R", rho_gas: "slug/ft^3" })
    }),
    defineRelation({
        id: "eq_chimney_air_density",
        name: "Ambient-Air Density",
        canonicalTex: "\\rho_a=\\frac{P_{atm}}{R_aT_a}",
        formula: "rho_air = P_atm / (R_air * T_air)",
        ...systemUnitVariants("rho_air = P_atm / (R_air * T_air)", { P_atm: "Pa", R_air: "J/(kg*ΔK)", T_air: "K", rho_air: "kg/m^3" }, { P_atm: "psf", R_air: "ft^2/(s^2*Δ°R)", T_air: "°R", rho_air: "slug/ft^3" })
    }),
    defineRelation({
        id: "eq_chimney_area",
        name: "Chimney Flow Area",
        canonicalTex: "A=\\frac{\\pi D^2}{4}",
        formula: "A_chimney = pi * (d_chimney^2) / 4",
        ...systemUnitVariants("A_chimney = pi * (d_chimney^2) / 4", { d_chimney: "m", A_chimney: "m^2" }, { d_chimney: "ft", A_chimney: "ft^2" })
    }),
    defineRelation({
        id: "eq_chimney_velocity",
        name: "Flue-Gas Mean Velocity",
        canonicalTex: "V_g=\\frac{\\dot m_g}{\\rho_gA}",
        formula: "V_gas = m_gas / (rho_gas * A_chimney)",
        ...systemUnitVariants("V_gas = m_gas / (rho_gas * A_chimney)", { m_gas: "kg/s", rho_gas: "kg/m^3", A_chimney: "m^2", V_gas: "m/s" }, { m_gas: "slug/s", rho_gas: "slug/ft^3", A_chimney: "ft^2", V_gas: "ft/s" })
    }),
    defineRelation({
        id: "eq_chimney_theoretical_draft",
        name: "Theoretical Natural Draft",
        canonicalTex: "P_{draft}=gH(\\rho_a-\\rho_g)",
        formula: "P_draft = g * h_chimney * (rho_air - rho_gas)",
        ...systemUnitVariants("P_draft = g * h_chimney * (rho_air - rho_gas)", { g: "m/s^2", h_chimney: "m", rho_air: "kg/m^3", rho_gas: "kg/m^3", P_draft: "Pa" }, { g: "ft/s^2", h_chimney: "ft", P_atm: "psf", R_air: "ft^2/(s^2*Δ°R)", T_air: "°R", R_g: "ft^2/(s^2*Δ°R)", T_gas: "°R", P_draft: "psf" }),
        // US density values are small differences of nearly equal rounded outputs.
        // Substituting the ideal-gas definitions avoids magnifying display rounding
        // before subtraction while retaining the same canonical density identities.
        variants: {
            SI: {
                formula: "P_draft = g * h_chimney * (rho_air - rho_gas)",
                requiredUnits: { g: "m/s^2", h_chimney: "m", rho_air: "kg/m^3", rho_gas: "kg/m^3", P_draft: "Pa" }
            },
            US: {
                formula: "P_draft = g * h_chimney * (P_atm / (R_air * T_air) - P_atm / (R_g * T_gas))",
                requiredUnits: { g: "ft/s^2", h_chimney: "ft", P_atm: "psf", R_air: "ft^2/(s^2*Δ°R)", T_air: "°R", R_g: "ft^2/(s^2*Δ°R)", T_gas: "°R", P_draft: "psf" }
            }
        },
        derivation: {
            title: "Buoyancy pressure difference between ambient air and hot flue gas",
            nodes: [
                { id: "air", equationId: "eq_chimney_air_density" },
                { id: "gas", equationId: "eq_chimney_gas_density" },
                { id: "draft", equationId: "eq_chimney_theoretical_draft" }
            ],
            edges: [
                { from: "air", to: "draft", operation: "compare ambient-air density" },
                { from: "gas", to: "draft", operation: "subtract flue-gas density" }
            ]
        }
    }),
    defineRelation({
        id: "eq_chimney_pressure_loss",
        name: "Friction and Minor-Loss Pressure Drop",
        canonicalTex: "\\Delta P_{loss}=\\left(f\\frac{L}{D}+K\\right)\\frac{\\rho_gV_g^2}{2}",
        formula: "P_loss = (f * L_chimney / d_chimney + K_total) * rho_gas * (V_gas^2) / 2",
        ...systemUnitVariants("P_loss = (f * L_chimney / d_chimney + K_total) * rho_gas * (V_gas^2) / 2", { f: "dimless", L_chimney: "m", d_chimney: "m", K_total: "dimless", rho_gas: "kg/m^3", V_gas: "m/s", P_loss: "Pa" }, { f: "dimless", L_chimney: "ft", d_chimney: "ft", K_total: "dimless", rho_gas: "slug/ft^3", V_gas: "ft/s", P_loss: "psf" }),
        derivation: {
            title: "Calculate resistance from gas velocity and total loss coefficient",
            nodes: [
                { id: "area", equationId: "eq_chimney_area" },
                { id: "velocity", equationId: "eq_chimney_velocity" },
                { id: "loss", equationId: "eq_chimney_pressure_loss" }
            ],
            edges: [
                { from: "area", to: "loss", operation: "provide flow area for continuity" },
                { from: "velocity", to: "loss", operation: "evaluate velocity pressure" }
            ]
        }
    }),
    defineRelation({
        id: "eq_chimney_available_draft",
        name: "Available Draft",
        canonicalTex: "P_{available}=P_{draft}-\\Delta P_{loss}",
        formula: "P_available = P_draft - P_loss",
        ...systemUnitVariants("P_available = P_draft - P_loss", { P_draft: "Pa", P_loss: "Pa", P_available: "Pa" }, { P_draft: "psf", P_loss: "psf", P_available: "psf" }),
        derivation: {
            title: "Subtract modeled flow losses from theoretical buoyancy draft",
            nodes: [
                { id: "draft", equationId: "eq_chimney_theoretical_draft" },
                { id: "loss", equationId: "eq_chimney_pressure_loss" },
                { id: "available", equationId: "eq_chimney_available_draft" }
            ],
            edges: [
                { from: "draft", to: "available", operation: "subtract total flow loss" },
                { from: "loss", to: "available", operation: "subtract from theoretical draft" }
            ]
        }
    })
]);

/**
 * Canonical collector heat-balance, absorber-flux, and radiative-property equations.
 */
import { defineRelation, systemUnitVariants } from "../../../../core/knowledge/relation_builder.js";
export const FLAT_PLATE_SOLAR_RELATIONS = Object.freeze([
    defineRelation({
        id: "eq_solar_collector_absorbed_heat",
        name: "Solar Heat Absorbed by the Collector",
        canonicalTex: "\\dot{Q}_{abs}=\\tau\\alpha AG",
        formula: "Q_abs = tau_g * alpha_abs * A_c * G"
    }),
    defineRelation({
        id: "eq_solar_collector_heat_loss",
        name: "Collector Heat Loss",
        canonicalTex: "\\dot{Q}_{loss}=UA(T_c-T_a)",
        formula: "Q_loss = U_L * A_c * (T_c - T_a)"
    }),
    defineRelation({
        id: "eq_solar_collector_useful_heat",
        name: "Useful Heat from Collector Heat Balance",
        canonicalTex: "\\dot{Q}_{useful}=\\dot{Q}_{abs}-\\dot{Q}_{loss}",
        formula: "Q_useful = Q_abs - Q_loss",
        derivation: {
            title: "Subtract the collector's combined thermal losses from absorbed solar heat",
            nodes: [
                { id: "absorbed", equationId: "eq_solar_collector_absorbed_heat" },
                { id: "loss", equationId: "eq_solar_collector_heat_loss" },
                { id: "useful", equationId: "eq_solar_collector_useful_heat" }
            ],
            edges: [
                { from: "absorbed", to: "useful", operation: "supply absorbed solar heat rate" },
                { from: "loss", to: "useful", operation: "subtract convection and radiation losses represented by the overall coefficient" }
            ]
        }
    }),
    defineRelation({
        id: "eq_solar_collector_water_heat",
        masteryId: "eq_solar_collector_useful_heat",
        name: "Useful Heat from Water-Side Energy Gain",
        canonicalTex: "\\dot{Q}_{useful}=\\dot{m}c_p(T_{w,out}-T_{w,in})",
        formula: "Q_useful = m_dot * c_p * (T_w_out - T_w_in)"
    }),
    defineRelation({
        id: "eq_solar_collector_efficiency",
        name: "Flat-Plate Solar Collector Efficiency",
        canonicalTex: "\\eta_c=\\frac{\\dot{Q}_{useful}}{AG}=\\tau\\alpha-U\\frac{T_c-T_a}{G}",
        formula: "eta_c = Q_useful / (A_c * G)",
        derivation: {
            title: "Divide useful collector heat by incident solar power over the collector area",
            nodes: [
                { id: "useful", equationId: "eq_solar_collector_useful_heat" },
                { id: "efficiency", equationId: "eq_solar_collector_efficiency" }
            ],
            edges: [{
                    from: "useful",
                    to: "efficiency",
                    operation: "divide useful heat rate by incident solar power A times G"
                }]
        }
    }),
    defineRelation({
        id: "eq_solar_absorber_solar_gain",
        name: "Absorbed Solar Surface Flux",
        canonicalTex: "\\dot{q}_{gain}=\\alpha_sG_s",
        formula: "q_gain = alpha_s * G_s"
    }),
    defineRelation({
        id: "eq_solar_absorber_radiation_loss",
        name: "Net Radiative Heat-Loss Flux",
        canonicalTex: "\\dot{q}_{rad}=\\varepsilon\\sigma(T_s^4-T_{sky}^4)",
        formula: "q_rad = epsilon_s * sigma * (T_s^(4) - T_sky^(4))",
        ...systemUnitVariants("q_rad = epsilon_s * sigma * (T_s^(4) - T_sky^(4))", { q_rad: "W/m^2", epsilon_s: "dimless", sigma: "W/(m^2*ΔK^4)", T_s: "K", T_sky: "K" }, { q_rad: "Btu/(h*ft^2)", epsilon_s: "dimless", sigma: "Btu/(h*ft^2*Δ°R^4)", T_s: "°R", T_sky: "°R" })
    }),
    defineRelation({
        id: "eq_solar_absorber_convection_loss",
        name: "Convective Heat-Loss Flux",
        canonicalTex: "\\dot{q}_{conv}=h(T_s-T_{air})",
        formula: "q_conv = h * (T_s - T_air)"
    }),
    defineRelation({
        id: "eq_solar_absorber_total_loss",
        name: "Total Absorber Surface Heat-Loss Flux",
        canonicalTex: "\\dot{q}_{loss}=\\dot{q}_{rad}+\\dot{q}_{conv}",
        formula: "q_loss_surface = q_rad + q_conv"
    }),
    defineRelation({
        id: "eq_solar_absorber_net_flux",
        name: "Net Solar Heat Flux Delivered by the Absorber",
        canonicalTex: "\\dot{q}_{net}=\\dot{q}_{gain}-\\dot{q}_{loss}",
        formula: "q_net = q_gain - q_loss_surface",
        derivation: {
            title: "Subtract radiative and convective surface losses from absorbed solar radiation",
            nodes: [
                { id: "gain", equationId: "eq_solar_absorber_solar_gain" },
                { id: "radiation", equationId: "eq_solar_absorber_radiation_loss" },
                { id: "convection", equationId: "eq_solar_absorber_convection_loss" },
                { id: "loss", equationId: "eq_solar_absorber_total_loss" },
                { id: "net", equationId: "eq_solar_absorber_net_flux" }
            ],
            edges: [
                { from: "gain", to: "net", operation: "supply absorbed solar gain" },
                { from: "radiation", to: "loss", operation: "one component of surface heat loss" },
                { from: "convection", to: "loss", operation: "the other component of surface heat loss" },
                { from: "loss", to: "net", operation: "subtract total surface heat loss" }
            ]
        }
    }),
    defineRelation({
        id: "eq_solar_blackbody_emissive_power",
        name: "Blackbody Emissive Power",
        canonicalTex: "E_B=\\sigma T_s^4",
        formula: "E_B = sigma * T_plate^(4)",
        ...systemUnitVariants("E_B = sigma * T_plate^(4)", { E_B: "W/m^2", sigma: "W/(m^2*ΔK^4)", T_plate: "K" }, { E_B: "Btu/(h*ft^2)", sigma: "Btu/(h*ft^2*Δ°R^4)", T_plate: "°R" })
    }),
    defineRelation({
        id: "eq_solar_total_emissivity",
        name: "Total Surface Emissivity",
        canonicalTex: "\\varepsilon=\\frac{E}{E_B}",
        formula: "epsilon_plate = E_plate / E_B",
        derivation: {
            title: "Compare the plate's emissive power with blackbody emissive power at the same absolute temperature",
            nodes: [
                { id: "blackbody", equationId: "eq_solar_blackbody_emissive_power" },
                { id: "emissivity", equationId: "eq_solar_total_emissivity" }
            ],
            edges: [{
                    from: "blackbody",
                    to: "emissivity",
                    operation: "supply blackbody emissive power at the plate temperature"
                }]
        }
    }),
    defineRelation({
        id: "eq_solar_plate_reflectivity",
        name: "Plate Reflectivity from Reflected Irradiation",
        canonicalTex: "\\rho=\\frac{G_{ref}}{G}",
        formula: "rho_plate = G_reflected / G_incident"
    }),
    defineRelation({
        id: "eq_solar_radiative_property_conservation",
        name: "Radiative Property Conservation",
        canonicalTex: "\\alpha+\\rho+\\tau=1",
        formula: "alpha_plate + rho_plate + tau_plate = 1"
    }),
    defineRelation({
        id: "eq_solar_opaque_plate_absorptivity",
        name: "Absorptivity of an Opaque Plate",
        canonicalTex: "\\alpha=1-\\rho",
        formula: "alpha_plate = 1 - rho_plate",
        derivation: {
            title: "Apply irradiation conservation to an opaque surface with zero transmissivity",
            nodes: [
                { id: "conservation", equationId: "eq_solar_radiative_property_conservation" },
                { id: "opaque", equationId: "eq_solar_opaque_plate_absorptivity" }
            ],
            edges: [{
                    from: "conservation",
                    to: "opaque",
                    operation: "set surface transmissivity to zero for an opaque plate"
                }]
        }
    })
]);

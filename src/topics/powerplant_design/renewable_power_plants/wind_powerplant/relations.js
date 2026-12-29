/**
 * Canonical Wind Powerplant equations.
 * Lecture equations are distinguished from the explicitly idealized operating-curve extension.
 */
import { defineRelation, compileRelations, systemUnitVariants } from "../../../../core/knowledge/relation_builder.js";
import { defineEquation } from "../../../../core/knowledge/equation.js";
import { uniformQuadratureFormula } from "../../../../core/physics/numerical_quadrature.js";
export function createWindPowerRelations(intervalCount = 12, method = "simpson_1_3") {
    if (!Number.isSafeInteger(intervalCount) || intervalCount < 1) {
        throw new RangeError("A wind profile requires a positive safe-integer interval count.");
    }
    const sampleCount = intervalCount + 1;
    const sampleNames = Array.from({ length: sampleCount }, (_, index) => "P_output_" + (index + 1));
    const items = [
        defineRelation({
            id: "eq_wind_air_density",
            name: "Air Density from the Ideal Gas Law",
            formula: "rho_air = P_amb / (R_air * T_air)",
            canonicalTex: "\\rho=\\frac{P}{RT}",
            ...systemUnitVariants("rho_air = P_amb / (R_air * T_air)", { P_amb: "Pa", R_air: "J/(kg*ΔK)", T_air: "K", rho_air: "kg/m^3" }, { P_amb: "psf", R_air: "ft*lb_f/(lb_m*Δ°R)", T_air: "°R", rho_air: "lb_m/ft^3" })
        }),
        defineRelation({
            id: "eq_wind_rotor_area",
            name: "Rotor Swept Area",
            formula: "A_rotor = pi * (D_rotor^2) / 4",
            canonicalTex: "A=\\frac{\\pi D^2}{4}"
        }),
        defineRelation({
            id: "eq_wind_volume_flow",
            name: "Volume Flow Rate through Rotor Swept Area",
            formula: "Q_vol = A_rotor * V_wind",
            canonicalTex: "\\dot Q=AV",
            ...systemUnitVariants("Q_vol = A_rotor * V_wind", { Q_vol: "m^3/s", A_rotor: "m^2", V_wind: "m/s" }, { Q_vol: "ft^3/s", A_rotor: "ft^2", V_wind: "ft/s" })
        }),
        defineRelation({
            id: "eq_wind_mass_flow_area",
            name: "Mass Flow Rate from Density, Area, and Wind Speed",
            formula: "m_dot = rho_air * A_rotor * V_wind",
            canonicalTex: "\\dot m=\\rho AV"
        }),
        defineRelation({
            id: "eq_wind_mass_flow_volume",
            name: "Mass Flow Rate from Density and Volume Flow",
            formula: "m_dot = rho_air * Q_vol",
            canonicalTex: "\\dot m=\\rho\\dot Q",
            masteryId: "eq_wind_mass_flow_area"
        }),
        defineRelation({
            id: "eq_wind_mechanical_energy_rate",
            name: "Mechanical Energy Rate of Flowing Air",
            formula: "P_mech_rate = m_dot * (P_amb / rho_air + (V_1^2) / 2 + g * z_1)",
            canonicalTex: "\\dot E_{mech}=\\dot m\\left(\\frac{P}{\\rho}+\\frac{V^2}{2}+gz\\right)",
            // Retain the governing equation, but do not invert it numerically: atmospheric P/rho
            // dominates V^2/2 and gz, making V_1 and z_1 ill-conditioned at the lecture givens.
            solverCapable: false,
            mastery: false,
            ...systemUnitVariants("P_mech_rate = m_dot * (P_amb / rho_air + (V_1^2) / 2 + g * z_1)", { P_mech_rate: "W", m_dot: "kg/s", P_amb: "Pa", rho_air: "kg/m^3", V_1: "m/s", g: "m/s^2", z_1: "m" }, { P_mech_rate: "ft-lb_f/s", m_dot: "lb_m/s", P_amb: "psf", rho_air: "lb_m/ft^3", V_1: "ft/s", g: "ft/s^2", z_1: "ft", g_c: "lb_m*ft/(lb_f*s^2)" }, "P_mech_rate = m_dot * (P_amb / rho_air + (V_1^2) / (2*g_c) + (g*z_1)/g_c)", "\\dot E_{mech}=\\dot m\\left(\\frac{P}{\\rho}+\\frac{V^2}{2g_c}+\\frac{gz}{g_c}\\right)")
        }),
        defineRelation({
            id: "eq_wind_available_power_mass_flow",
            name: "Available Wind Kinetic Power from Mass Flow",
            formula: "P_wind = m_dot * (V_wind^2) / 2",
            canonicalTex: "\\dot W_{available}=\\frac{1}{2}\\dot mV^2",
            masteryId: "eq_wind_available_power"
        }),
        defineRelation({
            id: "eq_wind_available_power_area",
            name: "Available Wind Power from Rotor Area",
            formula: "P_wind = rho_air * A_rotor * (V_wind^3) / 2",
            canonicalTex: "\\dot W_{available}=\\frac{1}{2}\\rho AV^3",
            masteryId: "eq_wind_available_power",
            derivation: {
                title: "Substitute the mass flow through the rotor swept area into the kinetic-energy rate",
                nodes: [
                    { id: "area", equationId: "eq_wind_rotor_area" },
                    { id: "flow", equationId: "eq_wind_mass_flow_area" },
                    { id: "kinetic", equationId: "eq_wind_available_power_mass_flow" },
                    { id: "available", equationId: "eq_wind_available_power_area" }
                ],
                edges: [
                    { from: "area", to: "available", operation: "define the rotor cross-sectional area" },
                    { from: "flow", to: "kinetic", operation: "substitute density times area times wind speed for mass flow" },
                    { from: "kinetic", to: "available", operation: "collect the wind-speed factors" }
                ]
            }
        }),
        defineRelation({
            id: "eq_wind_sample_available_power",
            name: "Available Wind Power at Each Profile Sample",
            formula: "P_wind_i = rho_air * A_rotor * (V_wind_i^3) / 2",
            canonicalTex: "P_{wind,i}=\\frac{1}{2}\\rho AV_i^3",
            indexed: true,
            masteryId: "eq_wind_available_power"
        }, { count: sampleCount }),
        defineRelation({
            id: "eq_wind_power_density_from_power",
            name: "Wind Power Density from Available Power",
            formula: "WPD = P_wind / A_rotor",
            canonicalTex: "WPD=\\frac{\\dot W_{available}}{A}",
            masteryId: "eq_wind_power_density"
        }),
        defineRelation({
            id: "eq_wind_power_density_flux",
            name: "Wind Power Density from Wind Speed",
            formula: "WPD = rho_air * (V_wind^3) / 2",
            canonicalTex: "WPD=\\frac{1}{2}\\rho V^3",
            masteryId: "eq_wind_power_density",
            derivation: {
                title: "Divide available wind power by the rotor swept area",
                nodes: [
                    { id: "power", equationId: "eq_wind_available_power_area" },
                    { id: "density", equationId: "eq_wind_power_density_flux" }
                ],
                edges: [{ from: "power", to: "density", operation: "divide by swept area and cancel area" }]
            }
        }),
        defineRelation({
            id: "eq_wind_average_power_density",
            name: "Wind Power Density Evaluated at Arithmetic Mean Wind Speed",
            formula: "WPD_avg = rho_air * (V_bar^3) / 2",
            canonicalTex: "WPD_{avg}=\\frac{1}{2}\\rho\\bar V^3"
        }),
        defineRelation({
            id: "eq_wind_profile_sample_count",
            name: "Wind Profile Sample Count",
            formula: "N_samples = N_intervals + 1",
            canonicalTex: "N=N_{intervals}+1"
        }),
        defineRelation({
            id: "eq_wind_profile_mean_speed",
            name: "Arithmetic Mean Wind Speed of the Sampled Profile",
            formula: "V_bar = sum(V_wind_i) / N_samples",
            canonicalTex: "\\bar V=\\frac{V_1+V_2+\\cdots+V_N}{N}",
        }, { count: sampleCount }),
        defineRelation({
            id: "eq_wind_mean_speed_cube_site_A",
            name: "Cube of Average Wind Speed from WPD at Location A",
            formula: "V3_A = 2 * WPD_A / rho_air",
            canonicalTex: "\\bar V_A^3=\\frac{2WPD_A}{\\rho}"
        }),
        defineRelation({
            id: "eq_wind_mean_speed_site_A",
            name: "Average Wind Speed from WPD at Location A",
            formula: "V_bar_A = V3_A^(1 / 3)",
            canonicalTex: "\\bar V_A=\\sqrt[3]{\\bar V_A^3}"
        }),
        defineRelation({
            id: "eq_wind_mean_speed_cube_site_B",
            name: "Cube of Average Wind Speed from WPD at Location B",
            formula: "V3_B = 2 * WPD_B / rho_air",
            canonicalTex: "\\bar V_B^3=\\frac{2WPD_B}{\\rho}"
        }),
        defineRelation({
            id: "eq_wind_mean_speed_site_B",
            name: "Average Wind Speed from WPD at Location B",
            formula: "V_bar_B = V3_B^(1 / 3)",
            canonicalTex: "\\bar V_B=\\sqrt[3]{\\bar V_B^3}"
        }),
        defineRelation({
            id: "eq_wind_site_area_A",
            name: "Swept Area at Location A",
            formula: "A_A = pi * (D_A^2) / 4",
            canonicalTex: "A_A=\\frac{\\pi D_A^2}{4}"
        }),
        defineRelation({
            id: "eq_wind_site_area_B",
            name: "Swept Area at Location B",
            formula: "A_B = pi * (D_B^2) / 4",
            canonicalTex: "A_B=\\frac{\\pi D_B^2}{4}"
        }),
        defineRelation({
            id: "eq_wind_site_power_A",
            name: "Wind Power Potential at Location A",
            formula: "P_A = WPD_A * A_A",
            canonicalTex: "\\dot W_A=WPD_AA_A"
        }),
        defineRelation({
            id: "eq_wind_site_power_B",
            name: "Wind Power Potential at Location B",
            formula: "P_B = WPD_B * A_B",
            canonicalTex: "\\dot W_B=WPD_BA_B"
        }),
        defineRelation({
            id: "eq_wind_site_power_ratio",
            name: "Ratio of Wind Power Potentials, Location A to B",
            formula: "power_ratio_A_B = P_A / P_B",
            canonicalTex: "\\frac{\\dot W_A}{\\dot W_B}=\\frac{WPD_A}{WPD_B}\\frac{D_A^2}{D_B^2}",
            derivation: {
                title: "Compare wind power density and swept rotor area between the two sites",
                nodes: [
                    { id: "site_a", equationId: "eq_wind_site_power_A" },
                    { id: "site_b", equationId: "eq_wind_site_power_B" },
                    { id: "ratio", equationId: "eq_wind_site_power_ratio" }
                ],
                edges: [
                    { from: "site_a", to: "ratio", operation: "use Location A power as the numerator" },
                    { from: "site_b", to: "ratio", operation: "use Location B power as the denominator" }
                ]
            }
        }),
        defineRelation({
            id: "eq_wind_rotor_radius",
            name: "Rotor Radius",
            formula: "R_rotor = D_rotor / 2",
            canonicalTex: "R=\\frac{D}{2}"
        }),
        defineRelation({
            id: "eq_wind_tip_speed_ratio",
            name: "Tip-Speed Ratio",
            formula: "lambda_tip = omega * R_rotor / V_wind",
            canonicalTex: "\\lambda=\\frac{\\omega R}{V}"
        }),
        defineRelation({
            id: "eq_wind_rotor_efficiency",
            name: "Rotor Power Coefficient from Shaft Power",
            formula: "C_p = P_shaft / P_wind",
            canonicalTex: "C_p=\\frac{\\dot W_{shaft}}{\\dot W_{available}}"
        }),
        defineRelation({
            id: "eq_wind_sample_shaft_power",
            name: "Shaft Power at Each Profile Sample",
            formula: "P_shaft_i = C_p * P_wind_i",
            canonicalTex: "P_{shaft,i}=C_pP_{wind,i}",
            indexed: true,
            masteryId: "eq_wind_rotor_efficiency"
        }, { count: sampleCount }),
        defineRelation({
            id: "eq_wind_gearbox_generator_efficiency",
            name: "Combined Gearbox and Generator Efficiency",
            formula: "eta_gearbox_generator = P_electric / P_shaft",
            canonicalTex: "\\eta_{gb/gen}=\\frac{\\dot W_{electric}}{\\dot W_{shaft}}"
        }),
        defineRelation({
            id: "eq_wind_sample_electric_power",
            name: "Electrical Power before Operating Limits at Each Sample",
            formula: "P_electric_i = P_shaft_i * eta_gearbox_generator",
            canonicalTex: "P_{e,i}=P_{shaft,i}\\eta_{gb/gen}",
            indexed: true,
            masteryId: "eq_wind_electric_power"
        }, { count: sampleCount }),
        defineRelation({
            id: "eq_wind_electric_power",
            name: "Electrical Power before Turbine Operating Limits",
            formula: "P_electric = P_shaft * eta_gearbox_generator",
            canonicalTex: "\\dot W_{electric}=\\dot W_{shaft}\\eta_{gb/gen}"
        }),
        defineRelation({
            id: "eq_wind_overall_efficiency_ratio",
            name: "Overall Wind-to-Electric Efficiency",
            formula: "eta_overall = P_electric / P_wind",
            canonicalTex: "\\eta_{overall}=\\frac{\\dot W_{electric}}{\\dot W_{available}}",
            masteryId: "eq_wind_overall_efficiency"
        }),
        defineRelation({
            id: "eq_wind_overall_efficiency_product",
            name: "Overall Efficiency from Component Efficiencies",
            formula: "eta_overall = C_p * eta_gearbox_generator",
            canonicalTex: "\\eta_{overall}=C_p\\eta_{gb/gen}",
            masteryId: "eq_wind_overall_efficiency"
        }),
        defineRelation({
            id: "eq_wind_operating_output",
            name: "Delivered Electrical Power after Operating and Rated Limits",
            formula: "P_output = P_electric * f_operating",
            canonicalTex: "P_{out}=P_e f_{op}"
        }),
        defineRelation({
            id: "eq_wind_sample_operating_output",
            name: "Delivered Electrical Power at Each Profile Sample",
            formula: "P_output_i = P_electric_i * f_operating_i",
            canonicalTex: "P_{out,i}=P_{e,i}f_{op,i}",
            indexed: true,
            masteryId: "eq_wind_operating_output"
        }, { count: sampleCount }),
        defineRelation({
            id: "eq_wind_rated_power",
            name: "Rated Power at the Rated Wind Speed in the Constant-Cp Model",
            formula: "P_rated = rho_air * A_rotor * (V_rated^3) * C_p * eta_gearbox_generator / 2",
            canonicalTex: "P_{rated}=\\frac{1}{2}\\rho AV_{rated}^3C_p\\eta_{gb/gen}"
        }),
        defineRelation({
            id: "eq_wind_cut_in_margin",
            name: "Wind-Speed Margin above Cut-in",
            formula: "V_margin_in = V_wind - V_cut_in",
            canonicalTex: "\\Delta V_{ci}=V-V_{ci}"
        }),
        defineRelation({
            id: "eq_wind_cut_out_margin",
            name: "Wind-Speed Margin below Cut-out",
            formula: "V_margin_out = V_cut_out - V_wind",
            canonicalTex: "\\Delta V_{co}=V_{co}-V"
        }),
        defineRelation({
            id: "eq_wind_inlet_speed",
            name: "Wind Speed at Turbine Inlet",
            formula: "V_1 = V_wind",
            canonicalTex: "V_1=V"
        }),
        defineRelation({
            id: "eq_wind_turbine_energy_balance",
            name: "Turbine Kinetic-Energy Balance",
            formula: "m_dot * (V_1^2) / 2 = P_shaft + m_dot * (V_2^2) / 2",
            canonicalTex: "\\dot m\\frac{V_1^2}{2}=\\dot W_{shaft}+\\dot m\\frac{V_2^2}{2}",
            ...systemUnitVariants("m_dot * (V_1^2) / 2 = P_shaft + m_dot * (V_2^2) / 2", { m_dot: "kg/s", V_1: "m/s", P_shaft: "W", V_2: "m/s" }, { m_dot: "lb_m/s", V_1: "ft/s", P_shaft: "ft-lb_f/s", V_2: "ft/s", g_c: "lb_m*ft/(lb_f*s^2)" }, "m_dot * (V_1^2) / (2*g_c) = P_shaft + m_dot * (V_2^2) / (2*g_c)", "\\dot m\\frac{V_1^2}{2g_c}=\\dot W_{shaft}+\\dot m\\frac{V_2^2}{2g_c}")
        }),
        defineRelation({
            id: "eq_wind_exit_velocity",
            name: "Exit Velocity from the Simplified Turbine Energy Balance",
            formula: "V_2 = V_1 * sqrt(1 - C_p)",
            canonicalTex: "V_2=V_1\\sqrt{1-C_p}",
            derivation: {
                title: "Combine the turbine kinetic-energy balance with the rotor efficiency definition",
                nodes: [
                    { id: "balance", equationId: "eq_wind_turbine_energy_balance" },
                    { id: "efficiency", equationId: "eq_wind_rotor_efficiency" },
                    { id: "exit", equationId: "eq_wind_exit_velocity" }
                ],
                edges: [
                    { from: "balance", to: "exit", operation: "isolate the downstream kinetic-energy term" },
                    { from: "efficiency", to: "exit", operation: "substitute shaft power as the extracted fraction of inlet kinetic power" }
                ]
            }
        }),
        defineRelation({
            id: "eq_wind_betz_limit",
            name: "Betz Maximum Power Coefficient",
            formula: "eta_betz_max = 16 / 27",
            canonicalTex: "\\eta_{Betz,max}=\\frac{16}{27}"
        }),
        defineRelation({
            id: "eq_wind_profile_duration",
            name: "Wind Profile Operating Duration",
            formula: "t_period = N_intervals * dt",
            canonicalTex: "t=N_{intervals}\\Delta t"
        }),
        defineRelation({
            id: "eq_wind_profile_energy",
            name: "Electrical Energy from the Delivered Wind-Power Profile",
            formula: uniformQuadratureFormula(sampleNames, "dt", method, "E_gen"),
            canonicalTex: "E_{gen}=\\int_{t_0}^{t_1}P_{out}(t)\\,dt"
        }),
        defineRelation({
            id: "eq_wind_average_power",
            name: "Average Delivered Electrical Power",
            formula: "P_avg = E_gen / t_period",
            canonicalTex: "P_{avg}=\\frac{E_{gen}}{t}"
        }),
        defineRelation({
            id: "eq_wind_rated_energy",
            name: "Rated-Energy Reference over the Same Period",
            formula: "E_rated = P_rated * t_period",
            canonicalTex: "E_{rated}=P_{rated}t"
        }),
        defineRelation({
            id: "eq_wind_capacity_factor",
            name: "Wind Turbine Capacity Factor over the Operating Period",
            formula: "CF = E_gen / E_rated",
            canonicalTex: "CF=\\frac{E_{gen}}{E_{rated}}"
        })
    ];
    const referenceEntities = [
        defineEquation({
            id: "eq_wind_operating_curve_definition",
            name: "Cut-in, Rated, and Cut-out Operating Curve",
            canonicalTex: "f_{op}(V)=\\begin{cases}0&V<V_{ci}\\\\1&V_{ci}\\leq V<V_{rated}\\\\P_{rated}/P_e(V)&V_{rated}\\leq V<V_{co}\\\\0&V\\geq V_{co}\\end{cases}",
            kind: "operating-model",
            mastery: false,
            provenance: {
                source: "Engr. John Yesua S. Hermo, Power Plant Design: Wind Powerplant, Video 1",
                note: "The three speed regions are lecture material. The constant-Cp cubic rise and rated-power factor are an idealized exercise model, not a measured turbine curve."
            }
        })
    ];
    return Object.freeze([...compileRelations(items), ...referenceEntities]);
}

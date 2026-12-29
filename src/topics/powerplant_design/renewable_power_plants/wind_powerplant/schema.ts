/**
 * Wind Powerplant variable inventory.
 * Wind power density is a distinct quantity kind from solar irradiance despite sharing its
 * physical power-per-area dimension.
 */
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";

interface WindVariableDefinition {
  readonly name: string;
  readonly symbol: string;
  readonly dimension: string;
  readonly unit: string;
  readonly isInteger?: boolean;
  readonly isConstant?: boolean;
  readonly constantClass?: string;
  readonly goalEligibility?: string;
  readonly display?: string;
  readonly aliases?: readonly string[];
  readonly nameAliases?: readonly string[];
  readonly symbolAliases?: readonly string[];
}

export function createWindPowerVarsDb(intervalCount: number = 12): Readonly<Record<string, WindVariableDefinition>> {
  if (!Number.isSafeInteger(intervalCount) || intervalCount < 1) {
    throw new RangeError("A wind profile requires a positive safe-integer interval count.");
  }
  const samples: Record<string, WindVariableDefinition> = {};
  for (let i = 1; i <= intervalCount + 1; i++) {
    samples["V_wind_" + i] = {
      name: "Wind Speed at Sample " + i,
      symbol: "V_{" + i + "}",
      dimension: DIMENSIONS.VELOCITY,
      unit: "m/s"
    };
    samples["P_wind_" + i] = {
      name: "Available Wind Power at Sample " + i,
      symbol: "P_{wind," + i + "}",
      dimension: DIMENSIONS.POWER,
      unit: "W"
    };
    samples["P_shaft_" + i] = {
      name: "Turbine Shaft Power at Sample " + i,
      symbol: "P_{shaft," + i + "}",
      dimension: DIMENSIONS.POWER,
      unit: "W"
    };
    samples["P_electric_" + i] = {
      name: "Unrestricted Electrical Power at Sample " + i,
      symbol: "P_{e," + i + "}",
      dimension: DIMENSIONS.POWER,
      unit: "W"
    };
    samples["f_operating_" + i] = {
      name: "Operating and Rated-Power Factor at Sample " + i,
      symbol: "f_{op," + i + "}",
      dimension: DIMENSIONS.DIMENSIONLESS,
      unit: "dimless"
    };
    samples["P_output_" + i] = {
      name: "Delivered Turbine Power at Sample " + i,
      symbol: "P_{out," + i + "}",
      dimension: DIMENSIONS.POWER,
      unit: "W"
    };
  }

  const variables: Record<string, WindVariableDefinition> = {
    ...samples,
    rho_air: { name: "Ambient Air Density", symbol: "\\rho", dimension: DIMENSIONS.DENSITY, unit: "kg/m^3" },
    P_amb: { name: "Ambient Absolute Pressure", symbol: "P", dimension: DIMENSIONS.PRESSURE, unit: "Pa" },
    T_air: { name: "Ambient Absolute Temperature", symbol: "T", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
    R_air: { name: "Specific Gas Constant of Air", symbol: "R", dimension: DIMENSIONS.SPECIFIC_GAS_CONSTANT, unit: "J/(kg*ΔK)", isConstant: true, constantClass: "material_property", goalEligibility: "sampled-only" },
    D_rotor: { name: "Rotor Diameter", symbol: "D", dimension: DIMENSIONS.LENGTH, unit: "m" },
    A_rotor: { name: "Rotor Swept Area", symbol: "A", dimension: DIMENSIONS.AREA, unit: "m^2" },
    R_rotor: { name: "Rotor Radius", symbol: "R", dimension: DIMENSIONS.LENGTH, unit: "m" },
    V_wind: { name: "Representative Wind Speed", symbol: "V", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    V_bar: { name: "Arithmetic Mean Wind Speed of the Profile", symbol: "\\bar V", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    V_1: { name: "Wind Speed at Turbine Inlet", symbol: "V_1", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    V_2: { name: "Wind Speed at Turbine Exit", symbol: "V_2", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    V3_A: { name: "Cube of Average Wind Speed at Location A", symbol: "\\bar V_A^3", dimension: DIMENSIONS.VELOCITY_CUBED, unit: "m^3/s^3" },
    V3_B: { name: "Cube of Average Wind Speed at Location B", symbol: "\\bar V_B^3", dimension: DIMENSIONS.VELOCITY_CUBED, unit: "m^3/s^3" },
    V_bar_A: { name: "Average Wind Speed at Location A", symbol: "\\bar V_A", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    V_bar_B: { name: "Average Wind Speed at Location B", symbol: "\\bar V_B", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    m_dot: { name: "Air Mass Flow Rate", symbol: "\\dot m", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
    Q_vol: { name: "Air Volume Flow Rate", symbol: "\\dot Q", dimension: DIMENSIONS.VOLUME_FLOW, unit: "m^3/s" },
    g: { name: "Acceleration Due to Gravity", symbol: "g", dimension: DIMENSIONS.ACCELERATION, unit: "m/s^2", isConstant: true },
    // Defined by the pound-force relation in U.S. engineering units: 1 lbf = 32.174 lbm·ft/s².
    g_c: { name: "U.S. Engineering Force-Mass Conversion Constant", symbol: "g_c", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", isConstant: true, display: "1" },
    z_1: { name: "Inlet Elevation above Datum", symbol: "z_1", dimension: DIMENSIONS.LENGTH, unit: "m" },
    P_mech_rate: { name: "Mechanical Energy Rate of Flowing Air", symbol: "\\dot E_{mech}", dimension: DIMENSIONS.POWER, unit: "W" },
    P_wind: { name: "Available Wind Kinetic Power", symbol: "\\dot W_{available}", dimension: DIMENSIONS.POWER, unit: "W" },
    WPD: { name: "Wind Power Density", symbol: "WPD", dimension: DIMENSIONS.POWER_DENSITY, unit: "W/m^2" },
    WPD_avg: { name: "Wind Power Density Evaluated at Mean Wind Speed", symbol: "WPD_{avg}", dimension: DIMENSIONS.POWER_DENSITY, unit: "W/m^2" },
    C_p: {
      name: "Rotor Power Coefficient",
      symbol: "C_p",
      aliases: ["Rotor Power Coefficient", "Wind Turbine Rotor Efficiency", "Rotor Efficiency"],
      nameAliases: ["Rotor Power Coefficient", "Wind Turbine Rotor Efficiency"],
      symbolAliases: ["C_p", "\\eta_{wt}"],
      dimension: DIMENSIONS.DIMENSIONLESS,
      unit: "dimless"
    },
    P_shaft: { name: "Mechanical Power Delivered to Turbine Shaft", symbol: "\\dot W_{shaft}", dimension: DIMENSIONS.POWER, unit: "W" },
    eta_gearbox_generator: { name: "Combined Gearbox and Generator Efficiency", symbol: "\\eta_{gb/gen}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    P_electric: { name: "Electrical Power before Operating Limits", symbol: "\\dot W_{electric}", dimension: DIMENSIONS.POWER, unit: "W" },
    eta_overall: { name: "Overall Wind-to-Electric Efficiency", symbol: "\\eta_{overall}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    omega: { name: "Rotor Angular Speed", symbol: "\\omega", dimension: DIMENSIONS.ROT_SPEED, unit: "rad/s" },
    lambda_tip: { name: "Tip-Speed Ratio", symbol: "\\lambda", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    eta_betz_max: { name: "Betz Maximum Power Coefficient", symbol: "\\eta_{Betz,max}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", isConstant: true },
    V_cut_in: { name: "Turbine Cut-in Wind Speed", symbol: "V_{ci}", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    V_rated: { name: "Turbine Rated Wind Speed", symbol: "V_{rated}", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    V_cut_out: { name: "Turbine Cut-out Wind Speed", symbol: "V_{co}", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    V_margin_in: { name: "Wind-Speed Margin above Cut-in", symbol: "\\Delta V_{ci}", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    V_margin_out: { name: "Wind-Speed Margin below Cut-out", symbol: "\\Delta V_{co}", dimension: DIMENSIONS.VELOCITY, unit: "m/s" },
    P_rated: { name: "Turbine Rated Electrical Power", symbol: "P_{rated}", dimension: DIMENSIONS.POWER, unit: "W" },
    f_operating: { name: "Operating and Rated-Power Factor", symbol: "f_{op}", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    P_output: { name: "Delivered Turbine Electrical Power", symbol: "P_{out}", dimension: DIMENSIONS.POWER, unit: "W" },
    dt: { name: "Uniform Wind-Profile Sample Interval", symbol: "\\Delta t", dimension: DIMENSIONS.TIME, unit: "s" },
    N_intervals: { name: "Number of Wind-Profile Intervals", symbol: "n", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", isInteger: true },
    N_samples: { name: "Number of Wind-Profile Samples", symbol: "N", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", isInteger: true },
    t_period: { name: "Wind-Profile Operating Duration", symbol: "t", dimension: DIMENSIONS.TIME, unit: "s" },
    E_gen: { name: "Electrical Energy Generated", symbol: "E_{gen}", dimension: DIMENSIONS.ENERGY, unit: "J" },
    E_rated: { name: "Rated-Energy Reference", symbol: "E_{rated}", dimension: DIMENSIONS.ENERGY, unit: "J" },
    P_avg: { name: "Average Delivered Electrical Power", symbol: "P_{avg}", dimension: DIMENSIONS.POWER, unit: "W" },
    CF: { name: "Wind Turbine Capacity Factor over the Profile", symbol: "CF", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
    WPD_A: { name: "Average Wind Power Density at Location A", symbol: "WPD_A", dimension: DIMENSIONS.POWER_DENSITY, unit: "W/m^2" },
    WPD_B: { name: "Average Wind Power Density at Location B", symbol: "WPD_B", dimension: DIMENSIONS.POWER_DENSITY, unit: "W/m^2" },
    D_A: { name: "Turbine Diameter at Location A", symbol: "D_A", dimension: DIMENSIONS.LENGTH, unit: "m" },
    D_B: { name: "Turbine Diameter at Location B", symbol: "D_B", dimension: DIMENSIONS.LENGTH, unit: "m" },
    A_A: { name: "Swept Area at Location A", symbol: "A_A", dimension: DIMENSIONS.AREA, unit: "m^2" },
    A_B: { name: "Swept Area at Location B", symbol: "A_B", dimension: DIMENSIONS.AREA, unit: "m^2" },
    P_A: { name: "Available Wind Power Potential at Location A", symbol: "\\dot W_A", dimension: DIMENSIONS.POWER, unit: "W" },
    P_B: { name: "Available Wind Power Potential at Location B", symbol: "\\dot W_B", dimension: DIMENSIONS.POWER, unit: "W" },
    power_ratio_A_B: { name: "Wind Power Potential Ratio, A to B", symbol: "\\dot W_A/\\dot W_B", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
  };
  return Object.freeze(variables);
}

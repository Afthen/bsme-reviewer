/**
 * Variables for flat-plate solar collection, absorber heat flux, and radiation.
 */
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";

export const FLAT_PLATE_SOLAR_VARS_DB = Object.freeze({
  tau_g: { name: "Glazing Transmissivity", symbol: "\\tau_g", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  alpha_abs: { name: "Absorber Plate Solar Absorptivity", symbol: "\\alpha", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  A_c: { name: "Collector Area", symbol: "A", dimension: DIMENSIONS.AREA, unit: "m^2" },
  G: { name: "Incident Solar Irradiance", symbol: "G", dimension: DIMENSIONS.IRRADIANCE, unit: "W/m^2" },
  U_L: { name: "Overall Collector Heat-Loss Coefficient", symbol: "U", dimension: DIMENSIONS.HEAT_TRANSFER_COEFF, unit: "W/(m^2*ΔK)" },
  T_c: { name: "Average Collector Temperature", symbol: "T_c", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
  T_a: { name: "Ambient Air Temperature", symbol: "T_a", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
  Q_abs: { name: "Absorbed Solar Heat Rate", symbol: "\\dot{Q}_{abs}", dimension: DIMENSIONS.POWER, unit: "W" },
  Q_loss: { name: "Collector Heat-Loss Rate", symbol: "\\dot{Q}_{loss}", dimension: DIMENSIONS.POWER, unit: "W" },
  Q_useful: { name: "Useful Heat Rate", symbol: "\\dot{Q}_{useful}", dimension: DIMENSIONS.POWER, unit: "W" },
  m_dot: { name: "Water Mass Flow Rate", symbol: "\\dot{m}", dimension: DIMENSIONS.MASS_FLOW, unit: "kg/s" },
  c_p: { name: "Water Specific Heat Capacity", symbol: "c_p", dimension: DIMENSIONS.SPECIFIC_HEAT_CAPACITY, unit: "J/(kg*ΔK)" },
  T_w_in: { name: "Water Inlet Temperature", symbol: "T_{w,in}", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
  T_w_out: { name: "Water Outlet Temperature", symbol: "T_{w,out}", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
  eta_c: { name: "Solar Collector Efficiency", symbol: "\\eta_c", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },

  alpha_s: { name: "Absorber Surface Solar Absorptivity", symbol: "\\alpha_s", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  epsilon_s: { name: "Absorber Surface Emissivity", symbol: "\\varepsilon", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  G_s: { name: "Solar Irradiance on Absorber", symbol: "G_s", dimension: DIMENSIONS.IRRADIANCE, unit: "W/m^2" },
  T_s: { name: "Absorber Surface Absolute Temperature", symbol: "T_s", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
  T_sky: { name: "Effective Sky Absolute Temperature", symbol: "T_{sky}", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
  T_air: { name: "Ambient Air Absolute Temperature", symbol: "T_{air}", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
  h: { name: "Convection Heat-Transfer Coefficient", symbol: "h", dimension: DIMENSIONS.HEAT_TRANSFER_COEFF, unit: "W/(m^2*ΔK)" },
  sigma: { name: "Stefan-Boltzmann Constant", symbol: "\\sigma", dimension: DIMENSIONS.STEFAN_BOLTZMANN, unit: "W/(m^2*ΔK^4)", isConstant: true, constantClass: "defining_constant", goalEligibility: "never", display: "0.0000000567" },
  q_gain: { name: "Absorbed Solar Energy Flux", symbol: "\\dot{q}_{gain}", dimension: DIMENSIONS.IRRADIANCE, unit: "W/m^2" },
  q_rad: { name: "Net Radiative Heat-Loss Flux", symbol: "\\dot{q}_{rad}", dimension: DIMENSIONS.IRRADIANCE, unit: "W/m^2" },
  q_conv: { name: "Convective Heat-Loss Flux", symbol: "\\dot{q}_{conv}", dimension: DIMENSIONS.IRRADIANCE, unit: "W/m^2" },
  q_loss_surface: { name: "Total Absorber Surface Heat-Loss Flux", symbol: "\\dot{q}_{loss}", dimension: DIMENSIONS.IRRADIANCE, unit: "W/m^2" },
  q_net: { name: "Net Heat Flux Delivered by Absorber", symbol: "\\dot{q}_{net}", dimension: DIMENSIONS.IRRADIANCE, unit: "W/m^2" },

  E_plate: { name: "Plate Emissive Power", symbol: "E", dimension: DIMENSIONS.IRRADIANCE, unit: "W/m^2" },
  E_B: { name: "Blackbody Emissive Power at Plate Temperature", symbol: "E_B", dimension: DIMENSIONS.IRRADIANCE, unit: "W/m^2" },
  T_plate: { name: "Opaque Plate Absolute Temperature", symbol: "T_s", dimension: DIMENSIONS.TEMPERATURE, unit: "K" },
  epsilon_plate: { name: "Total Plate Emissivity", symbol: "\\varepsilon", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  G_incident: { name: "Incident Irradiation on Opaque Plate", symbol: "G", dimension: DIMENSIONS.IRRADIANCE, unit: "W/m^2" },
  G_reflected: { name: "Reflected Irradiation from Opaque Plate", symbol: "G_{ref}", dimension: DIMENSIONS.IRRADIANCE, unit: "W/m^2" },
  rho_plate: { name: "Plate Reflectivity", symbol: "\\rho", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  tau_plate: { name: "Plate Transmissivity", symbol: "\\tau", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" },
  alpha_plate: { name: "Plate Total Absorptivity", symbol: "\\alpha", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless" }
});

/**
 * Independent SI ground truth for wind-resource, turbine, and electrical-output calculations.
 * The lecture Problem 1 givens are converted to SI for the default worked example.
 * Rated power, cut-in/cut-out speeds, and drivetrain efficiency are illustrative model inputs,
 * not instructor-supplied turbine data or empirical performance claims.
 */
import {
  commonQuadratureIntervalMultiple,
  DEFAULT_QUADRATURE_METHOD,
  integrateUniform
} from "../../../../core/physics/numerical_quadrature.js";
import type { QuadratureMethod } from "../../../../core/physics/numerical_quadrature.js";
import { getConstantValue } from "../../../../core/physics/constants_registry.js";
import { convertUnitValue } from "../../../../cas/units/index.js";
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
import { projectTopicSystem } from "../../../../core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "../../../../core/knowledge/topic_system_projection.js";
import { createWindPowerVarsDb } from "./schema.js";

export interface WindPowerSystemOptions {
  sys?: TopicSystem | undefined;
  inputs?: Readonly<Record<string, unknown>> | undefined;
  windSpeedSamples?: readonly number[] | null | undefined;
  timeStep?: number | undefined;
  count?: number | undefined;
  method?: QuadratureMethod | undefined;
}

const DEFAULT_INPUTS = Object.freeze({
  // Video 2 Problem 1 givens are converted from their stated U.S. units at the input boundary.
  P_amb: convertUnitValue(14.5, "psi", "Pa", DIMENSIONS.PRESSURE),
  // Video 2 uses T(°R) = T(°F) + 460, so its 75°F datum is 535°R.
  T_air: convertUnitValue(535, "°R", "K", DIMENSIONS.TEMPERATURE),
  R_air: convertUnitValue(53.34, "ft*lb_f/(lb_m*Δ°R)", "J/(kg*ΔK)", DIMENSIONS.SPECIFIC_GAS_CONSTANT),
  D_rotor: convertUnitValue(90, "ft", "m", DIMENSIONS.LENGTH),
  V_wind: convertUnitValue(20, "ft/s", "m/s", DIMENSIONS.VELOCITY),
  z_1: 1, // Illustrative nonzero elevation above datum keeps the mechanical-energy equation invertible for g.
  // Video 5 identifies 30–40% as typical; 0.36 is an illustrative value within that lecture range.
  C_p: 0.36,
  // Generator, rotor-speed, and operating limits below are synthetic exercise assumptions.
  eta_gearbox_generator: 0.94,
  omega: 1.5,
  P_rated: 300000,
  V_cut_in: 3.5,
  V_cut_out: 25,
  // Exact site comparison givens from lecture Problem 2.
  WPD_A: 250,
  WPD_B: 500,
  D_A: 40,
  D_B: 20
});

function hasOwn(object: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function positiveFinite(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(name + " must be positive and finite.");
  }
  return value;
}

function nonNegativeFinite(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new RangeError(name + " must be non-negative and finite.");
  }
  return value;
}

function efficiency(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0 || value > 1) {
    throw new RangeError(name + " must be greater than zero and no greater than one.");
  }
  return value;
}

function evaluateOperatingFactor(speed: number, electricalPower: number, cutIn: number, ratedSpeed: number, cutOut: number, ratedPower: number): number {
  if (speed < cutIn || speed >= cutOut) return 0;
  if (speed < ratedSpeed) return 1;
  return Math.min(1, ratedPower / electricalPower);
}

export function createWindPowerSystem({
  sys = "SI",
  inputs = {},
  windSpeedSamples = null,
  timeStep = 3600,
  count = commonQuadratureIntervalMultiple(),
  method = DEFAULT_QUADRATURE_METHOD
}: WindPowerSystemOptions = {}): ProjectedTopicSystem {
  if (!inputs || typeof inputs !== "object" || Array.isArray(inputs)) {
    throw new TypeError("Wind inputs must be an object of canonical SI variable values.");
  }
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("A wind profile requires a positive safe-integer interval count.");
  }
  positiveFinite(timeStep, "Wind-profile sample interval");

  const merged = { ...DEFAULT_INPUTS, ...inputs };
  const P_amb_input = positiveFinite(merged.P_amb, "Ambient absolute pressure");
  const T_air = positiveFinite(merged.T_air, "Ambient absolute temperature");
  const R_air = positiveFinite(merged.R_air, "Specific gas constant of air");

  let rho_air = hasOwn(inputs, "rho_air")
    ? positiveFinite(inputs.rho_air, "Ambient air density")
    : P_amb_input / (R_air * T_air);
  let P_amb = P_amb_input;
  if (hasOwn(inputs, "rho_air")) {
    if (hasOwn(inputs, "P_amb")) {
      const impliedDensity = P_amb_input / (R_air * T_air);
      if (Math.abs(impliedDensity - rho_air) > Math.max(1, rho_air) * 1e-10) {
        throw new RangeError("Supplied air density, pressure, temperature, and gas constant do not satisfy the ideal-gas relation.");
      }
    } else {
      P_amb = rho_air * R_air * T_air;
    }
  }

  let speeds: number[];
  if (windSpeedSamples === null) {
    const referenceSpeed = positiveFinite(merged.V_wind, "Representative wind speed");
    speeds = Array(count + 1).fill(referenceSpeed);
  } else {
    if (!Array.isArray(windSpeedSamples) || windSpeedSamples.length !== count + 1) {
      throw new TypeError("A wind-speed profile must contain exactly one value at each of its " +
        (count + 1) + " uniformly spaced sample points.");
    }
    if (hasOwn(inputs, "V_wind")) {
      throw new TypeError("Supply either windSpeedSamples or inputs.V_wind, not both.");
    }
    speeds = windSpeedSamples.map((value, index) => nonNegativeFinite(value, "Wind-speed sample " + (index + 1)));
  }
  const V_bar = speeds.reduce((sum, value) => sum + value, 0) / speeds.length;
  const V_wind = V_bar;

  const D_rotor = positiveFinite(merged.D_rotor, "Rotor diameter");
  const A_rotor = Math.PI * D_rotor * D_rotor / 4;
  const R_rotor = D_rotor / 2;
  const C_p = efficiency(merged.C_p, "Rotor power coefficient");
  const eta_betz_max = 16 / 27;
  if (C_p > eta_betz_max) {
    throw new RangeError("Rotor power coefficient cannot exceed the Betz limit of 16/27.");
  }
  const eta_gearbox_generator = efficiency(merged.eta_gearbox_generator, "Combined gearbox and generator efficiency");
  const eta_overall = C_p * eta_gearbox_generator;
  const g = getConstantValue("g", "SI");
  const z_1 = Number(merged.z_1);
  if (!Number.isFinite(z_1)) throw new RangeError("Inlet elevation must be finite.");

  const P_wind = 0.5 * rho_air * A_rotor * Math.pow(V_wind, 3);
  const m_dot = rho_air * A_rotor * V_wind;
  const Q_vol = A_rotor * V_wind;
  const P_mech_rate = m_dot * (P_amb / rho_air + Math.pow(V_wind, 2) / 2 + g * z_1);
  const P_shaft = C_p * P_wind;
  const P_electric = P_shaft * eta_gearbox_generator;
  const WPD = P_wind / A_rotor;
  const WPD_avg = 0.5 * rho_air * Math.pow(V_bar, 3);
  const V_1 = V_wind;
  const V_2 = V_1 * Math.sqrt(1 - C_p);

  const omega = positiveFinite(merged.omega, "Rotor angular speed");
  // Tip-speed ratio is undefined at zero freestream speed; use zero as the calm-profile
  // convention so an all-calm interval can still produce a finite zero-energy result.
  const lambda_tip = V_wind > 0 ? omega * R_rotor / V_wind : 0;

  const ratedSpeedProvided = hasOwn(inputs, "V_rated");
  const ratedPowerProvided = hasOwn(inputs, "P_rated");
  let V_rated: number;
  let P_rated: number;
  if (ratedSpeedProvided) {
    V_rated = positiveFinite(inputs.V_rated, "Rated wind speed");
    const impliedRatedPower = 0.5 * rho_air * A_rotor * Math.pow(V_rated, 3) *
      C_p * eta_gearbox_generator;
    P_rated = ratedPowerProvided
      ? positiveFinite(inputs.P_rated, "Turbine rated power")
      : impliedRatedPower;
    if (ratedPowerProvided &&
        Math.abs(P_rated - impliedRatedPower) > Math.max(1, P_rated) * 1e-9) {
      throw new RangeError("Rated power and rated wind speed do not close under the constant-Cp model.");
    }
  } else {
    P_rated = positiveFinite(merged.P_rated, "Turbine rated power");
    V_rated = Math.cbrt(2 * P_rated / (rho_air * A_rotor * C_p * eta_gearbox_generator));
  }
  const V_cut_in = positiveFinite(merged.V_cut_in, "Turbine cut-in speed");
  const V_cut_out = positiveFinite(merged.V_cut_out, "Turbine cut-out speed");
  if (!(V_cut_in < V_rated && V_rated < V_cut_out)) {
    throw new RangeError("Turbine speeds must satisfy cut-in < rated < cut-out.");
  }
  const V_margin_in = V_wind - V_cut_in;
  const V_margin_out = V_cut_out - V_wind;

  const sampleWindPower = speeds.map(speed => 0.5 * rho_air * A_rotor * Math.pow(speed, 3));
  const sampleShaftPower = sampleWindPower.map(power => C_p * power);
  const sampleElectricPower = sampleShaftPower.map(power => power * eta_gearbox_generator);
  const sampleOperatingFactors = speeds.map((speed, index) =>
    evaluateOperatingFactor(speed, sampleElectricPower[index]!, V_cut_in, V_rated, V_cut_out, P_rated)
  );
  const sampleOutputPower = sampleElectricPower.map((power, index) => power * sampleOperatingFactors[index]!);

  const f_operating = evaluateOperatingFactor(V_wind, P_electric, V_cut_in, V_rated, V_cut_out, P_rated);
  const P_output = P_electric * f_operating;
  const N_intervals = count;
  const N_samples = count + 1;
  const dt = timeStep;
  const t_period = N_intervals * dt;
  const E_gen = integrateUniform(sampleOutputPower, dt, method);
  const P_avg = E_gen / t_period;
  const E_rated = P_rated * t_period;
  const CF = E_gen / E_rated;

  const WPD_A = positiveFinite(merged.WPD_A, "Location A wind power density");
  const WPD_B = positiveFinite(merged.WPD_B, "Location B wind power density");
  const D_A = positiveFinite(merged.D_A, "Location A turbine diameter");
  const D_B = positiveFinite(merged.D_B, "Location B turbine diameter");
  const V3_A = 2 * WPD_A / rho_air;
  const V3_B = 2 * WPD_B / rho_air;
  const V_bar_A = Math.cbrt(V3_A);
  const V_bar_B = Math.cbrt(V3_B);
  const A_A = Math.PI * D_A * D_A / 4;
  const A_B = Math.PI * D_B * D_B / 4;
  const P_A = WPD_A * A_A;
  const P_B = WPD_B * A_B;
  const power_ratio_A_B = P_A / P_B;

  const values: Record<string, number> = {
    ...Object.fromEntries(speeds.map((value, index) => ["V_wind_" + (index + 1), value])),
    ...Object.fromEntries(sampleWindPower.map((value, index) => ["P_wind_" + (index + 1), value])),
    ...Object.fromEntries(sampleShaftPower.map((value, index) => ["P_shaft_" + (index + 1), value])),
    ...Object.fromEntries(sampleElectricPower.map((value, index) => ["P_electric_" + (index + 1), value])),
    ...Object.fromEntries(sampleOperatingFactors.map((value, index) => ["f_operating_" + (index + 1), value])),
    ...Object.fromEntries(sampleOutputPower.map((value, index) => ["P_output_" + (index + 1), value])),
    rho_air, P_amb, T_air, R_air, D_rotor, A_rotor, R_rotor, V_wind, V_bar, V_1, V_2,
    m_dot, Q_vol, g, g_c: 1, z_1, P_mech_rate, P_wind, WPD, WPD_avg, C_p, P_shaft,
    eta_gearbox_generator, P_electric, eta_overall, omega, lambda_tip, eta_betz_max,
    V_cut_in, V_rated, V_cut_out, V_margin_in, V_margin_out, P_rated, f_operating,
    P_output, dt, N_intervals, N_samples, t_period, E_gen, E_rated, P_avg, CF,
    WPD_A, WPD_B, D_A, D_B, A_A, A_B, V3_A, V3_B, V_bar_A, V_bar_B, P_A, P_B, power_ratio_A_B
  };

  const usUnits: Record<string, string> = {
    rho_air: "lb_m/ft^3",
    P_amb: "psi",
    T_air: "°R",
    R_air: "ft*lb_f/(lb_m*Δ°R)",
    D_rotor: "ft",
    A_rotor: "ft^2",
    R_rotor: "ft",
    V_wind: "ft/s",
    V_bar: "ft/s",
    V_1: "ft/s",
    V_2: "ft/s",
    V3_A: "ft^3/s^3",
    V3_B: "ft^3/s^3",
    V_bar_A: "ft/s",
    V_bar_B: "ft/s",
    m_dot: "lb_m/s",
    Q_vol: "ft^3/s",
    g: "ft/s^2",
    g_c: "lb_m*ft/(lb_f*s^2)",
    z_1: "ft",
    P_mech_rate: "ft-lb_f/s",
    P_wind: "ft-lb_f/s",
    WPD: "Btu/(h*ft^2)",
    WPD_avg: "Btu/(h*ft^2)",
    P_shaft: "ft-lb_f/s",
    P_electric: "ft-lb_f/s",
    V_cut_in: "ft/s",
    V_rated: "ft/s",
    V_cut_out: "ft/s",
    V_margin_in: "ft/s",
    V_margin_out: "ft/s",
    P_rated: "ft-lb_f/s",
    P_output: "ft-lb_f/s",
    dt: "s",
    t_period: "s",
    E_gen: "ft-lb_f",
    E_rated: "ft-lb_f",
    P_avg: "ft-lb_f/s",
    D_A: "ft",
    D_B: "ft",
    A_A: "ft^2",
    A_B: "ft^2",
    P_A: "ft-lb_f/s",
    P_B: "ft-lb_f/s",
    WPD_A: "Btu/(h*ft^2)",
    WPD_B: "Btu/(h*ft^2)"
  };
  for (let i = 1; i <= count + 1; i++) {
    usUnits["V_wind_" + i] = "ft/s";
    usUnits["P_wind_" + i] = "ft-lb_f/s";
    usUnits["P_shaft_" + i] = "ft-lb_f/s";
    usUnits["P_electric_" + i] = "ft-lb_f/s";
    usUnits["P_output_" + i] = "ft-lb_f/s";
  }
  return projectTopicSystem(createWindPowerVarsDb(count), values, sys, usUnits);
}

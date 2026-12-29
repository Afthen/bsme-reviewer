/**
 * Independent SI ground truth for a PV array driven by a sampled irradiance profile.
 * Inverter clipping is enforced at each sample before AC energy integration.
 */
import { integrateUniform, DEFAULT_QUADRATURE_METHOD } from "@core/physics/numerical_quadrature.js";
import type { QuadratureMethod } from "@core/physics/numerical_quadrature.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
import { createSolarPvVarsDb } from "@topics/powerplant_design/renewable_power_plants/solar_photovoltaic/schema.js";

export interface SolarPvSystemOptions {
  sys?: TopicSystem | undefined;
  irradianceSamples?: readonly number[] | null | undefined;
  timeStep?: number | undefined;
  arrayArea?: number | undefined;
  moduleEfficiency?: number | undefined;
  inverterEfficiency?: number | undefined;
  derateFactor?: number | undefined;
  inverterRatedPower?: number | undefined;
  method?: QuadratureMethod | undefined;
  count?: number | undefined;
}

function defaultProfile(count: number): number[] {
  // Sample the daylight interval at interior points so every default sample
  // has positive irradiance and each indexed conversion equation is invertible.
  return Array.from({ length: count + 1 }, (_, index) => {
    const phase = Math.PI * (index + 1) / (count + 2);
    return 0.8 * Math.sin(phase) ** 1.35;
  });
}

function validatePositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(name + " must be positive and finite.");
  }
}

function validateEfficiency(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0 || value > 1) {
    throw new RangeError(name + " must be greater than zero and no greater than one.");
  }
}

export function createSolarPvSystem({
  sys = "SI",
  irradianceSamples = null,
  timeStep = 1,
  arrayArea = 100,
  moduleEfficiency = 0.20,
  inverterEfficiency = 0.97,
  derateFactor = 0.94,
  inverterRatedPower = 12,
  method = DEFAULT_QUADRATURE_METHOD,
  count = 12
}: SolarPvSystemOptions = {}): ProjectedTopicSystem {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("A PV irradiance profile requires a positive safe-integer interval count.");
  }
  validatePositive(timeStep, "PV sample interval");
  validatePositive(arrayArea, "PV array area");
  validatePositive(inverterRatedPower, "Inverter rated AC power");
  validateEfficiency(moduleEfficiency, "Module efficiency");
  validateEfficiency(inverterEfficiency, "Inverter efficiency");
  validateEfficiency(derateFactor, "Balance-of-system derating factor");

  const irradiance: readonly number[] = irradianceSamples === null ? defaultProfile(count) : irradianceSamples;
  if (!Array.isArray(irradiance) || irradiance.length !== count + 1) {
    throw new TypeError("A PV irradiance profile must contain exactly one value at each of its " +
      (count + 1) + " uniformly spaced sample points.");
  }
  if (irradiance.some(value => !Number.isFinite(value) || value < 0)) {
    throw new RangeError("PV irradiance samples must be finite and non-negative.");
  }
  const G_solar = irradiance.reduce((maximum, value) => Math.max(maximum, value), 0);
  if (G_solar <= 0) throw new RangeError("A PV irradiance profile must contain a positive sample.");

  const dcSamples = irradiance.map(G => G * arrayArea * moduleEfficiency);
  const unclippedSamples = dcSamples.map(P => P * inverterEfficiency * derateFactor);
  const clipFactors = unclippedSamples.map(P => Math.min(1, inverterRatedPower / Math.max(P, Number.MIN_VALUE)));
  const acSamples = unclippedSamples.map((P, index) => P * clipFactors[index]!);
  const dt = timeStep;
  const N_intervals = count;
  const t_sun = count * dt;
  const H_solar = integrateUniform(irradiance, dt, method);
  const E_solar_incident = H_solar * arrayArea;
  const E_gen = integrateUniform(acSamples, dt, method);
  const P_avg = E_gen / t_sun;
  const E_rated = inverterRatedPower * t_sun;
  const CF = E_gen / E_rated;
  const eta_yield = E_gen / E_solar_incident;

  const peakIndex = irradiance.indexOf(G_solar);
  const P_dc = dcSamples[peakIndex]!;
  const P_ac_unclipped = unclippedSamples[peakIndex]!;
  const f_clip = clipFactors[peakIndex]!;
  const P_ac = acSamples[peakIndex]!;

  const values: Record<string, number> = {
    ...Object.fromEntries(irradiance.map((value, i) => ["G_" + (i + 1), value])),
    ...Object.fromEntries(dcSamples.map((value, i) => ["P_dc_" + (i + 1), value])),
    ...Object.fromEntries(unclippedSamples.map((value, i) => ["P_ac_unclipped_" + (i + 1), value])),
    ...Object.fromEntries(clipFactors.map((value, i) => ["f_clip_" + (i + 1), value])),
    ...Object.fromEntries(acSamples.map((value, i) => ["P_ac_" + (i + 1), value])),
    G_solar, A_array: arrayArea, eta_module: moduleEfficiency,
    eta_inverter: inverterEfficiency, eta_derate: derateFactor,
    P_dc, P_ac_unclipped, f_clip, P_ac,
    P_ac_rated: inverterRatedPower, dt, N_intervals, t_sun,
    H_solar, E_solar_incident, E_gen, P_avg, E_rated, CF, eta_yield
  };

  const usUnits: Record<string, string> = {
    G_solar: "Btu/(h*ft^2)",
    A_array: "ft^2",
    P_dc: "Btu/h",
    P_ac_unclipped: "Btu/h",
    P_ac: "Btu/h",
    P_ac_rated: "Btu/h",
    dt: "h",
    t_sun: "h",
    H_solar: "Btu/ft^2",
    E_solar_incident: "Btu",
    E_gen: "Btu",
    P_avg: "Btu/h",
    E_rated: "Btu"
  };
  for (let i = 1; i <= count + 1; i++) {
    usUnits["G_" + i] = "Btu/(h*ft^2)";
    usUnits["P_dc_" + i] = "Btu/h";
    usUnits["P_ac_unclipped_" + i] = "Btu/h";
    usUnits["P_ac_" + i] = "Btu/h";
  }
  const state = projectTopicSystem(createSolarPvVarsDb(count), values, sys, usUnits);
  // Preserve the defining peak-power identity after independent unit projections;
  // the recomputation only removes floating-point drift between equivalent conversions.
  const projectedG = state.G_solar;
  const projectedArea = state.A_array;
  const projectedEfficiency = state.eta_module;
  if (typeof projectedG !== "number" || typeof projectedArea !== "number" || typeof projectedEfficiency !== "number") {
    throw new Error("Projected PV state did not retain numeric peak-power inputs.");
  }
  return { ...state, P_dc: projectedG * projectedArea * projectedEfficiency };
}

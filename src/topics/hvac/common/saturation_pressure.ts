/**
 * ASHRAE Handbook—Fundamentals (2009/F17), Hyland–Wexler saturation
 * pressure over ice and liquid water. Inputs/outputs are canonical SI:
 * absolute temperature in K and saturation pressure in Pa.
 *
 * Ice validity: -100°C through 0°C.
 * Liquid-water validity: 0°C through 200°C.
 */
export type SaturationPhase = "ice" | "liquid" | "auto";
export type DewFrostPhase = "ice" | "liquid" | "boundary";

export interface DewFrostPointOptions {
  readonly pressureTolerancePa?: number;
  readonly temperatureToleranceK?: number;
  readonly maxIterations?: number;
}

export interface DewFrostPointResult {
  readonly temperatureK: number;
  readonly phase: DewFrostPhase;
  readonly pressurePa: number;
  readonly residualPa: number;
  readonly iterations: number;
}

const K_FREEZING = 273.15;
const ICE_MIN_K = 173.15;
const WATER_MAX_K = 473.15;

function saturationIcePa(T: number): number {
  const lnP =
    -5674.5359 / T +
    6.3925247 -
    9.6778430e-3 * T +
    6.2215701e-7 * T ** 2 +
    2.0747825e-9 * T ** 3 -
    9.4840240e-13 * T ** 4 +
    4.1635019 * Math.log(T);
  return Math.exp(lnP);
}

function saturationWaterPa(T: number): number {
  const lnP =
    -5800.2206 / T +
    1.3914993 -
    4.8640239e-2 * T +
    4.1764768e-5 * T ** 2 -
    1.4452093e-8 * T ** 3 +
    6.5459673 * Math.log(T);
  return Math.exp(lnP);
}

function assertTemperature(T: number): void {
  if (!Number.isFinite(T)) throw new TypeError("Absolute temperature must be finite.");
}

function assertPhase(phase: string): asserts phase is SaturationPhase {
  if (phase !== "ice" && phase !== "liquid" && phase !== "auto") {
    throw new RangeError("Phase must be 'ice', 'liquid', or 'auto'.");
  }
}

/**
 * Return phase-aware saturation pressure in Pa for an absolute temperature K.
 * Auto selects ice below 0°C and liquid water at/above 0°C.
 */
export function saturationPressurePa(temperatureK: number, phase: SaturationPhase = "auto"): number {
  const T = Number(temperatureK);
  assertTemperature(T);
  assertPhase(phase);
  const selected = phase === "auto" ? (T < K_FREEZING ? "ice" : "liquid") : phase;

  if (selected === "ice") {
    if (T < ICE_MIN_K || T > K_FREEZING) {
      throw new RangeError("Ice saturation pressure is valid from -100°C to 0°C.");
    }
    return saturationIcePa(T);
  }

  if (T < K_FREEZING || T > WATER_MAX_K) {
    throw new RangeError("Liquid-water saturation pressure is valid from 0°C to 200°C.");
  }
  return saturationWaterPa(T);
}

/**
 * Invert saturation pressure to a dew/frost point using bounded bisection.
 * The small ice/liquid pressure gap at 0°C is treated as the shared phase
 * boundary and returns exactly 273.15 K with phase='boundary'.
 */
export function dewFrostPointFromPressurePa(
  vaporPressurePa: number,
  {
    pressureTolerancePa = 1e-6,
    temperatureToleranceK = 1e-8,
    maxIterations = 100
  }: DewFrostPointOptions = {}
): DewFrostPointResult {
  const target = Number(vaporPressurePa);
  if (!(Number.isFinite(target) && target > 0)) {
    throw new RangeError("Vapor pressure must be finite and positive.");
  }
  if (!(Number.isFinite(pressureTolerancePa) && pressureTolerancePa > 0) ||
      !(Number.isFinite(temperatureToleranceK) && temperatureToleranceK > 0) ||
      !Number.isSafeInteger(maxIterations) || maxIterations < 1) {
    throw new RangeError("Inverse saturation solver tolerances and iteration limit must be positive.");
  }

  const iceAtZero = saturationIcePa(K_FREEZING);
  const waterAtZero = saturationWaterPa(K_FREEZING);
  const iceAtMinimum = saturationIcePa(ICE_MIN_K);
  const waterAtMaximum = saturationWaterPa(WATER_MAX_K);

  if (target < iceAtMinimum || target > waterAtMaximum) {
    throw new RangeError("Vapor pressure is outside the ASHRAE ice/liquid inverse validity range.");
  }

  if (target > iceAtZero && target < waterAtZero) {
    return {
      temperatureK: K_FREEZING,
      phase: "boundary",
      pressurePa: target,
      residualPa: Math.min(target - iceAtZero, waterAtZero - target),
      iterations: 0
    };
  }

  const phase = target <= iceAtZero ? "ice" : "liquid";
  let low = phase === "ice" ? ICE_MIN_K : K_FREEZING;
  let high = phase === "ice" ? K_FREEZING : WATER_MAX_K;
  const evaluate = phase === "ice" ? saturationIcePa : saturationWaterPa;
  let midpoint = (low + high) / 2;
  let pressure = evaluate(midpoint);
  let iterations = 0;

  while (iterations < maxIterations) {
    iterations += 1;
    midpoint = (low + high) / 2;
    pressure = evaluate(midpoint);
    const residual = pressure - target;
    if (Math.abs(residual) <= pressureTolerancePa || high - low <= temperatureToleranceK) break;
    if (residual < 0) low = midpoint;
    else high = midpoint;
  }

  const residualPa = evaluate(midpoint) - target;
  if (Math.abs(residualPa) > pressureTolerancePa && high - low > temperatureToleranceK) {
    throw new Error("Inverse saturation solver did not converge within its declared tolerances.");
  }

  return {
    temperatureK: midpoint,
    phase,
    pressurePa: evaluate(midpoint),
    residualPa,
    iterations
  };
}

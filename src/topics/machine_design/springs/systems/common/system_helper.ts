/**
 * Shared typed ground-truth builder for Series and Parallel spring systems.
 */
import type { SpringSystemGroundTruth, SpringSystemHelperOptions } from "@topics/machine_design/springs/types.js";

export function createSpringSystemGroundTruth(
  { sys = "SI", isParallel = false, count = 3, varsDb = {} }: SpringSystemHelperOptions = {}
): SpringSystemGroundTruth {
  const isUS = sys === "US";
  if (!Number.isInteger(count) || count < 1 || count > 5) {
    throw new RangeError("Spring system element count must be an integer from 1 through 5.");
  }

  const k_rates: number[] = isUS
    ? [20.0, 30.0, 40.0, 50.0, 60.0].slice(0, count)
    : [1.0, 1.5, 2.0, 2.5, 3.0].slice(0, count);
  let k_T: number;
  let F_T: number;
  let delta_T: number;
  const F_arr: number[] = [];
  const delta_arr: number[] = [];

  if (isParallel) {
    k_T = k_rates.reduce((sum, rate) => sum + rate, 0);
    delta_T = isUS ? 1.5 : 25.0;
    F_T = k_T * delta_T;
    for (let index = 0; index < count; index++) {
      const rate = k_rates[index];
      if (rate === undefined) throw new RangeError("Missing spring rate for the requested element count.");
      delta_arr[index] = delta_T;
      F_arr[index] = rate * delta_T;
    }
  } else {
    const sumRecip = k_rates.reduce((sum, rate) => sum + 1 / rate, 0);
    k_T = 1 / sumRecip;
    F_T = isUS ? 120.0 : 500.0;
    delta_T = F_T / k_T;
    for (let index = 0; index < count; index++) {
      const rate = k_rates[index];
      if (rate === undefined) throw new RangeError("Missing spring rate for the requested element count.");
      F_arr[index] = F_T;
      delta_arr[index] = F_T / rate;
    }
  }

  const units: Record<string, string> = {
    F_T: isUS ? "lb" : "N",
    delta_T: isUS ? "in" : "mm",
    k_T: isUS ? "lb/in" : "N/mm"
  };
  const result: SpringSystemGroundTruth = { sys, F_T, delta_T, k_T, _names: {}, _u: units };

  for (let index = 1; index <= count; index++) {
    const rate = k_rates[index - 1];
    const force = F_arr[index - 1];
    const deflection = delta_arr[index - 1];
    if (rate === undefined || force === undefined || deflection === undefined) {
      throw new RangeError("Spring system sample set does not contain the requested element count.");
    }
    result[`k_${index}`] = rate;
    result[`F_${index}`] = force;
    result[`delta_${index}`] = deflection;
    units[`k_${index}`] = isUS ? "lb/in" : "N/mm";
    units[`F_${index}`] = isUS ? "lb" : "N";
    units[`delta_${index}`] = isUS ? "in" : "mm";
  }

  for (const [key, metadata] of Object.entries(varsDb)) {
    if (!metadata) continue;
    result._names[key] = metadata.nameAliases?.[0] || metadata.name || key;
  }
  return result;
}

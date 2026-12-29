/**
 * src/topics/machine_design/springs/period_frequency/system.js
 * Ground truth generator for spring & pendulum period/frequency.
 */

import { PERIOD_FREQUENCY_VARS_DB } from "@topics/machine_design/springs/period_frequency/schema.js";
import { convertUnitValue } from "@cas/units/index.js";

import type { SpringNumericSystem, SpringSystemOptions } from "@topics/machine_design/springs/types.js";

export function createPeriodFrequencySystem({ sys = "SI" }: SpringSystemOptions = {}): SpringNumericSystem {
  const isUS = sys === "US";

  let T_period: number, f: number, m: number, k: number, L_p: number, g: number, n_cycle: number;
  let _u: Record<string, string>;
  n_cycle = 1;
  const radiansPerCycle = convertUnitValue(n_cycle, "rev", "rad");

  if (isUS) {
    m = 10.0; // lb (pound_mass)
    k = 50.0; // lb/ft
    g = 32.2; // ft/s^2
    const massLengthPerForceToTimeSquared = convertUnitValue(1, "lb_m*ft/lb_f", "s^2");

    T_period = radiansPerCycle * Math.sqrt((m / k) * massLengthPerForceToTimeSquared);
    f = 1 / T_period;
    L_p = g * Math.pow(T_period / radiansPerCycle, 2);

    _u = {
      n_cycle: "rev", T_period: "s", f: "Hz", m: "lb_m", k: "lb_f/ft", L_p: "ft", g: "ft/s^2"
    };
  } else {
    m = 2.5; // kg
    k = 1000.0; // N/m
    g = 9.81; // m/s^2

    T_period = radiansPerCycle * Math.sqrt(m / k);
    f = 1 / T_period;
    L_p = g * Math.pow(T_period / radiansPerCycle, 2);

    _u = {
      n_cycle: "rev", T_period: "s", f: "Hz", m: "kg", k: "N/m", L_p: "m", g: "m/s^2"
    };
  }

  const _names: Record<string, string> = {};
  for (const [key, meta] of Object.entries(PERIOD_FREQUENCY_VARS_DB)) {
    _names[key] = meta.nameAliases?.[0] || meta.name;
  }

  return { sys, n_cycle, T_period, f, m, k, L_p, g, _names, _u };
}

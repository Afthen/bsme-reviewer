/**
 * Independent SI ground truth for sampled variable loads and recursive demand diversity.
 * Numerical integration is evaluated before the output unit frame is projected.
 */
import { integrateUniform } from "../../../../core/numerical_quadrature.js";
import { projectPowerplantSystem } from "../../common/system_utils.js";
import { DEFAULT_DEMAND_HIERARCHY } from "./demand_hierarchy/model.js";
import { createDemandHierarchySystem } from "./demand_hierarchy/system.js";
import { createVariableLoadsVarsDb } from "./schema.js";

const randomBetween = (min, max) => min + Math.random() * (max - min);

export function createVariableLoadsSystem({
  sys = "SI",
  count = 12,
  method = "simpson_1_3",
  hierarchy = DEFAULT_DEMAND_HIERARCHY
} = {}) {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("A sampled load profile requires a positive safe-integer interval count.");
  }

  const demand = createDemandHierarchySystem(hierarchy, randomBetween);
  const Max_Load = demand.rootPeak;
  const firstHarmonic = randomBetween(0.12, 0.22);
  const secondHarmonic = randomBetween(0.06, 0.12);
  const baselineFraction = 1 - firstHarmonic - secondHarmonic;
  const dt = randomBetween(0.5, 2);
  const Hours_Period = count * dt;
  const N_intervals = count;

  const samples = Array.from({ length: count + 1 }, (_, index) => {
    const phase = 2 * Math.PI * index / count;
    const shape = baselineFraction +
      firstHarmonic * Math.cos(phase) +
      secondHarmonic * Math.cos(2 * phase);
    return Max_Load * shape;
  });
  samples[0] = Max_Load;
  samples[count] = Max_Load;

  const E_total = integrateUniform(samples, dt, method);
  const Avg_Load = E_total / Hours_Period;
  const Rated_Cap = Max_Load * randomBetween(1.05, 1.35);
  const E_max = Rated_Cap * Hours_Period;
  const LF = Avg_Load / Max_Load;
  const CF = E_total / E_max;
  const ROP = Rated_Cap - Max_Load;
  const Reserve_Margin = ROP / Max_Load;
  const P_total_max = Max_Load;

  const values = {
    ...demand.values,
    ...Object.fromEntries(samples.map((value, index) => ["P_" + index, value])),
    dt,
    N_intervals,
    Avg_Load,
    Max_Load,
    Rated_Cap,
    E_total,
    E_max,
    Hours_Period,
    P_total_max,
    ROP,
    Reserve_Margin,
    LF,
    CF
  };

  const varsDb = createVariableLoadsVarsDb(count, hierarchy);
  const usUnits = {
    dt: "h",
    Hours_Period: "h",
    E_total: "Btu",
    E_max: "Btu",
    Max_Load: "Btu/h",
    Rated_Cap: "Btu/h",
    P_total_max: "Btu/h",
    Sum_Max_Loads: "Btu/h",
    ROP: "Btu/h"
  };
  for (let i = 0; i <= count; i++) {
    usUnits["P_" + i] = "Btu/h";
  }
  for (const key of Object.keys(varsDb)) {
    if (key.startsWith("P_peak_n") || key.startsWith("P_sum_n")) {
      usUnits[key] = "Btu/h";
    }
  }

  return projectPowerplantSystem(varsDb, values, sys, usUnits);
}

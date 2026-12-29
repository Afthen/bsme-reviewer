/**
 * Independent SI ground truth for sampled variable loads and recursive demand diversity.
 * Numerical integration is evaluated before the output unit frame is projected.
 */
import {
  commonQuadratureIntervalMultiple,
  DEFAULT_QUADRATURE_METHOD,
  integrateUniform
} from "@core/physics/numerical_quadrature.js";
import type { QuadratureMethod } from "@core/physics/numerical_quadrature.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
import { DEFAULT_DEMAND_HIERARCHY } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import type { DemandNodeInput } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import { createDemandHierarchySystem } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/system.js";
import type { DemandHierarchySystemResult } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/system.js";
import { createVariableLoadsVarsDb } from "@topics/powerplant_design/plant_operation/variable_loads/schema.js";

export interface VariableLoadsSystemOptions {
  sys?: TopicSystem | undefined;
  count?: number | null | undefined;
  method?: QuadratureMethod | undefined;
  hierarchy?: DemandNodeInput | undefined;
  loadSamples?: readonly number[] | null | undefined;
  timeStep?: number | null | undefined;
  ratedCapacity?: number | null | undefined;
  rng?: (() => number) | undefined;
}

export function createVariableLoadsSystem({
  sys = "SI",
  count = null,
  method = DEFAULT_QUADRATURE_METHOD,
  hierarchy = DEFAULT_DEMAND_HIERARCHY,
  loadSamples = null,
  timeStep = null,
  ratedCapacity = null,
  rng = Math.random
}: VariableLoadsSystemOptions = {}): ProjectedTopicSystem {
  const randomBetween = (min: number, max: number): number => min + rng() * (max - min);
  const intervalCount = count ?? (
    Array.isArray(loadSamples) ? loadSamples.length - 1 : 12
  );
  if (!Number.isSafeInteger(intervalCount) || intervalCount < 1) {
    throw new RangeError("A sampled load profile requires a positive safe-integer interval count.");
  }
  if (loadSamples !== null &&
      (!Array.isArray(loadSamples) || loadSamples.length !== intervalCount + 1)) {
    throw new TypeError("A load profile must provide exactly one sample at each of its " +
      (intervalCount + 1) + " grid points.");
  }

  let samples: number[];
  let demand: DemandHierarchySystemResult;
  if (loadSamples) {
    if (loadSamples.some(value => !Number.isFinite(value) || value < 0)) {
      throw new RangeError("Measured load samples must be finite and non-negative.");
    }
    const observedPeak = loadSamples.reduce((peak, value) => Math.max(peak, value), 0);
    if (observedPeak <= 0) {
      throw new RangeError("A load profile must contain a positive peak demand.");
    }
    const hierarchyRoot: DemandNodeInput = Object.prototype.hasOwnProperty.call(hierarchy, "peakLoad")
      ? hierarchy
      : { ...hierarchy, peakLoad: observedPeak };
    demand = createDemandHierarchySystem(hierarchyRoot, randomBetween);
    const mismatch = Math.abs(demand.rootPeak - observedPeak);
    if (mismatch > Math.max(1, observedPeak) * 1e-10) {
      throw new RangeError("The demand hierarchy root peak must match the load-profile peak.");
    }
    samples = [...loadSamples];
  } else {
    demand = createDemandHierarchySystem(hierarchy, randomBetween);
    const firstHarmonic = randomBetween(0.12, 0.22);
    const secondHarmonic = randomBetween(0.06, 0.12);
    const baselineFraction = 1 - firstHarmonic - secondHarmonic;
    samples = Array.from({ length: intervalCount + 1 }, (_, index) => {
      const phase = 2 * Math.PI * index / intervalCount;
      const shape = baselineFraction +
        firstHarmonic * Math.cos(phase) +
        secondHarmonic * Math.cos(2 * phase);
      return demand.rootPeak * shape;
    });
    samples[0] = demand.rootPeak;
    samples[intervalCount] = demand.rootPeak;
  }

  const Max_Load = demand.rootPeak;
  const dt = timeStep ?? randomBetween(0.5, 2);
  if (!Number.isFinite(dt) || dt <= 0) {
    throw new RangeError("Uniform load-sample spacing must be positive and finite.");
  }
  const Hours_Period = intervalCount * dt;
  const N_intervals = intervalCount;
  const E_total = integrateUniform(samples, dt, method);
  const Avg_Load = E_total / Hours_Period;
  const Rated_Cap = ratedCapacity ?? Max_Load * randomBetween(1.05, 1.35);
  if (!Number.isFinite(Rated_Cap) || Rated_Cap <= Max_Load) {
    throw new RangeError("Plant rated capacity must be finite and exceed coincident peak load.");
  }
  const E_max = Rated_Cap * Hours_Period;
  const LF = Avg_Load / Max_Load;
  const CF = E_total / E_max;
  const ROP = Rated_Cap - Max_Load;
  const Reserve_Margin = ROP / Max_Load;
  const P_total_max = Max_Load;

  const values: Record<string, number> = {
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

  const varsDb = createVariableLoadsVarsDb(intervalCount, hierarchy);
  const usUnits: Record<string, string> = {
    dt: "h",
    Avg_Load: "Btu/h",
    Hours_Period: "h",
    E_total: "Btu",
    E_max: "Btu",
    Max_Load: "Btu/h",
    Rated_Cap: "Btu/h",
    P_total_max: "Btu/h",
    Sum_Max_Loads: "Btu/h",
    ROP: "Btu/h"
  };
  for (let i = 0; i <= intervalCount; i++) {
    usUnits["P_" + i] = "Btu/h";
  }
  for (const key of Object.keys(varsDb)) {
    if (key.startsWith("P_peak_n") || key.startsWith("P_sum_n")) {
      usUnits[key] = "Btu/h";
    }
  }

  return projectTopicSystem(varsDb, values, sys, usUnits);
}

/**
 * Independent SI ground truth for a recursive electrical-demand hierarchy.
 * Reverse-preorder evaluation avoids an artificial maximum hierarchy depth.
 */
import { flattenDemandHierarchy } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import type { DemandNodeInput } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import {
  demandDiversityKey,
  demandPeakKey,
  demandSumKey
} from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/schema.js";

export interface DemandHierarchySystemResult {
  readonly rootPeak: number;
  readonly values: Readonly<Record<string, number>>;
}

export function createDemandHierarchySystem(
  root: DemandNodeInput,
  randomBetween: (min: number, max: number) => number
): DemandHierarchySystemResult {
  if (typeof randomBetween !== "function") {
    throw new TypeError("Demand hierarchy generation requires a randomBetween function.");
  }

  const { nodes } = flattenDemandHierarchy(root);
  const values: Record<string, number> = {};
  const peaks: number[] = Array(nodes.length);

  for (let index = nodes.length - 1; index >= 0; index--) {
    const node = nodes[index]!;
    let childPeakSum = 0;
    for (const childIndex of node.childIndexes) {
      const childPeak = peaks[childIndex];
      if (childPeak === undefined || !Number.isFinite(childPeak)) {
        throw new Error("Demand hierarchy child [" + nodes[childIndex]!.id + "] was not evaluated.");
      }
      childPeakSum += childPeak;
    }

    let peak: number;
    if (Object.prototype.hasOwnProperty.call(node.source, "peakLoad")) {
      const peakLoad = node.source.peakLoad;
      if (typeof peakLoad !== "number" || !Number.isFinite(peakLoad) || peakLoad <= 0) {
        throw new RangeError("Demand peak at [" + node.id + "] must be positive and finite.");
      }
      peak = peakLoad;
    } else if (node.childIndexes.length > 0) {
      peak = childPeakSum * randomBetween(0.72, 0.94);
    } else {
      peak = randomBetween(700, 4500);
    }

    if (!Number.isFinite(peak) || peak <= 0) {
      throw new RangeError("Demand peak at [" + node.id + "] must be positive and finite.");
    }
    if (node.childIndexes.length > 0 && peak > childPeakSum) {
      throw new RangeError(
        "Coincident peak at [" + node.id + "] cannot exceed the sum of child individual peaks."
      );
    }

    peaks[index] = peak;
    values[demandPeakKey(node)] = peak;
    if (node.childIndexes.length > 0) {
      values[demandSumKey(node)] = childPeakSum;
      values[demandDiversityKey(node)] = childPeakSum / peak;
    }
  }

  const rootPeak = peaks[0];
  if (rootPeak === undefined) {
    throw new Error("Demand hierarchy root was not evaluated.");
  }
  return Object.freeze({
    rootPeak,
    values: Object.freeze(values)
  });
}

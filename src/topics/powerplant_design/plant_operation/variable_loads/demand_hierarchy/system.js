/**
 * Independent SI ground truth for a recursive electrical-demand hierarchy.
 */
import { flattenDemandHierarchy } from "./model.js";
import {
  demandDiversityKey,
  demandPeakKey,
  demandSumKey
} from "./schema.js";

export function createDemandHierarchySystem(root, randomBetween) {
  if (typeof randomBetween !== "function") {
    throw new TypeError("Demand hierarchy generation requires a randomBetween function.");
  }

  const { nodes } = flattenDemandHierarchy(root);
  const values = {};

  function calculate(index) {
    const node = nodes[index];
    const childPeaks = node.childIndexes.map(calculate);
    const sum = childPeaks.reduce((total, peak) => total + peak, 0);

    let peak;
    if (Object.prototype.hasOwnProperty.call(node.source, "peakLoad")) {
      if (!Number.isFinite(node.source.peakLoad) || node.source.peakLoad <= 0) {
        throw new RangeError("Demand peak at [" + node.id + "] must be positive and finite.");
      }
      peak = node.source.peakLoad;
    } else if (childPeaks.length > 0) {
      peak = sum * randomBetween(0.72, 0.94);
    } else {
      peak = randomBetween(700, 4500);
    }

    if (!Number.isFinite(peak) || peak <= 0) {
      throw new RangeError("Demand peak at [" + node.id + "] must be positive and finite.");
    }
    if (childPeaks.length > 0 && peak > sum) {
      throw new RangeError(
        "Coincident peak at [" + node.id + "] cannot exceed the sum of child individual peaks."
      );
    }

    values[demandPeakKey(node)] = peak;
    if (childPeaks.length > 0) {
      values[demandSumKey(node)] = sum;
      values[demandDiversityKey(node)] = sum / peak;
    }
    return peak;
  }

  const rootPeak = calculate(0);
  return Object.freeze({
    rootPeak,
    values: Object.freeze(values)
  });
}

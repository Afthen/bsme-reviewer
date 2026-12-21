/**
 * Independent SI ground truth for a recursive electrical-demand hierarchy.
 * Reverse-preorder evaluation avoids an artificial maximum hierarchy depth.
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
  const peaks = Array(nodes.length);

  for (let index = nodes.length - 1; index >= 0; index--) {
    const node = nodes[index];
    let childPeakSum = 0;
    for (const childIndex of node.childIndexes) {
      const childPeak = peaks[childIndex];
      if (!Number.isFinite(childPeak)) {
        throw new Error("Demand hierarchy child [" + nodes[childIndex].id + "] was not evaluated.");
      }
      childPeakSum += childPeak;
    }

    let peak;
    if (Object.prototype.hasOwnProperty.call(node.source, "peakLoad")) {
      if (!Number.isFinite(node.source.peakLoad) || node.source.peakLoad <= 0) {
        throw new RangeError("Demand peak at [" + node.id + "] must be positive and finite.");
      }
      peak = node.source.peakLoad;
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

  return Object.freeze({
    rootPeak: peaks[0],
    values: Object.freeze(values)
  });
}

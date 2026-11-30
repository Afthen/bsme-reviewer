/**
 * Demand-hierarchy variable projection.
 * Every internal node gets its own child-peak sum and diversity factor.
 */
import { DIMENSIONS } from "../../../../../core/dimensions.js";
import { flattenDemandHierarchy } from "./model.js";

export function demandPeakKey(node) {
  return node.index === 0 ? "Max_Load" : "P_peak_n" + node.index;
}

export function demandSumKey(node) {
  return node.index === 0 ? "Sum_Max_Loads" : "P_sum_n" + node.index;
}

export function demandDiversityKey(node) {
  return node.index === 0 ? "DF" : "DF_n" + node.index;
}

export function createDemandHierarchyVarsDb(root) {
  const { nodes } = flattenDemandHierarchy(root);
  const vars = {};

  for (const node of nodes) {
    if (node.index > 0) {
      vars[demandPeakKey(node)] = {
        name: node.name + " Coincident Maximum Demand",
        symbol: "P_{max," + node.index + "}",
        dimension: DIMENSIONS.POWER,
        unit: "kW"
      };
    }
    if (node.childIndexes.length > 0 && node.index > 0) {
      vars[demandSumKey(node)] = {
        name: "Sum of Individual Maximum Demands at " + node.name,
        symbol: "P_{sum," + node.index + "}",
        dimension: DIMENSIONS.POWER,
        unit: "kW"
      };
      vars[demandDiversityKey(node)] = {
        name: "Diversity Factor at " + node.name,
        symbol: "DF_{" + node.index + "}",
        dimension: DIMENSIONS.DIMENSIONLESS,
        unit: "dimless"
      };
    }
  }
  return Object.freeze(vars);
}

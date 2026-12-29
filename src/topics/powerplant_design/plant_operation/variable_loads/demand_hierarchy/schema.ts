/**
 * Demand-hierarchy variable projection.
 * Every internal node gets its own child-peak sum and diversity factor.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { flattenDemandHierarchy } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import type { DemandHierarchyNode, DemandNodeInput } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";

interface DemandStatementCollection {
  readonly id: string;
  readonly index: number;
  readonly rowName: string;
  readonly title: string;
  readonly rowLabel: string;
  readonly columnId: string;
  readonly columnLabel: string;
  readonly columnOrder: number;
}

interface DemandVariableDefinition {
  readonly name: string;
  readonly symbol: string;
  readonly dimension: string;
  readonly unit: string;
  readonly statementCollection: DemandStatementCollection;
}

type StatementCollectionColumns = readonly [columnId: string, columnLabel: string, columnOrder: number];

export function demandPeakKey(node: DemandHierarchyNode): string {
  return node.index === 0 ? "Max_Load" : "P_peak_n" + node.index;
}

export function demandSumKey(node: DemandHierarchyNode): string {
  return node.index === 0 ? "Sum_Max_Loads" : "P_sum_n" + node.index;
}

export function demandDiversityKey(node: DemandHierarchyNode): string {
  return node.index === 0 ? "DF" : "DF_n" + node.index;
}

const DEMAND_COLLECTION_ID = "powerplant-demand-hierarchy";

function statementCollection(node: DemandHierarchyNode, columnId: string, columnLabel: string, columnOrder: number): DemandStatementCollection {
  return Object.freeze({
    id: DEMAND_COLLECTION_ID,
    index: node.index,
    rowName: node.name,
    title: "Powerplant demand hierarchy",
    rowLabel: "Demand node",
    columnId,
    columnLabel,
    columnOrder
  });
}

function demandVariable(
  node: DemandHierarchyNode,
  name: string,
  symbol: string,
  dimension: string,
  unit: string,
  collection: StatementCollectionColumns
): DemandVariableDefinition {
  return {
    name,
    symbol,
    dimension,
    unit,
    statementCollection: statementCollection(node, ...collection)
  };
}

export function createDemandHierarchyVarsDb(root: DemandNodeInput): Readonly<Record<string, DemandVariableDefinition>> {
  const { nodes } = flattenDemandHierarchy(root);
  const vars: Record<string, DemandVariableDefinition> = {};

  for (const node of nodes) {
    const peakKey = demandPeakKey(node);
    vars[peakKey] = demandVariable(
      node,
      node.name + " Coincident Maximum Demand",
      node.index === 0 ? "P_{max}" : "P_{max," + node.index + "}",
      DIMENSIONS.POWER,
      "kW",
      ["coincident-peak", "Coincident maximum demand", 1]
    );

    if (node.childIndexes.length > 0) {
      const sumKey = demandSumKey(node);
      const diversityKey = demandDiversityKey(node);
      vars[sumKey] = demandVariable(
        node,
        "Sum of Individual Maximum Demands at " + node.name,
        node.index === 0 ? "P_{sum,max}" : "P_{sum," + node.index + "}",
        DIMENSIONS.POWER,
        "kW",
        ["sum-of-child-peaks", "Sum of child maximum demands", 2]
      );
      vars[diversityKey] = demandVariable(
        node,
        "Diversity Factor at " + node.name,
        node.index === 0 ? "DF" : "DF_{" + node.index + "}",
        DIMENSIONS.DIMENSIONLESS,
        "dimless",
        ["diversity-factor", "Diversity factor", 3]
      );
    }
  }
  return Object.freeze(vars);
}

/**
 * Demand-hierarchy variable projection.
 * Every internal node gets its own child-peak sum and diversity factor.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { flattenDemandHierarchy } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
export function demandPeakKey(node) {
    return node.index === 0 ? "Max_Load" : "P_peak_n" + node.index;
}
export function demandSumKey(node) {
    return node.index === 0 ? "Sum_Max_Loads" : "P_sum_n" + node.index;
}
export function demandDiversityKey(node) {
    return node.index === 0 ? "DF" : "DF_n" + node.index;
}
const DEMAND_COLLECTION_ID = "powerplant-demand-hierarchy";
function statementCollection(node, columnId, columnLabel, columnOrder) {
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
function demandVariable(node, name, symbol, dimension, unit, collection) {
    return {
        name,
        symbol,
        dimension,
        unit,
        statementCollection: statementCollection(node, ...collection)
    };
}
export function createDemandHierarchyVarsDb(root) {
    const { nodes } = flattenDemandHierarchy(root);
    const vars = {};
    for (const node of nodes) {
        const peakKey = demandPeakKey(node);
        vars[peakKey] = demandVariable(node, node.name + " Coincident Maximum Demand", node.index === 0 ? "P_{max}" : "P_{max," + node.index + "}", DIMENSIONS.POWER, "kW", ["coincident-peak", "Coincident maximum demand", 1]);
        if (node.childIndexes.length > 0) {
            const sumKey = demandSumKey(node);
            const diversityKey = demandDiversityKey(node);
            vars[sumKey] = demandVariable(node, "Sum of Individual Maximum Demands at " + node.name, node.index === 0 ? "P_{sum,max}" : "P_{sum," + node.index + "}", DIMENSIONS.POWER, "kW", ["sum-of-child-peaks", "Sum of child maximum demands", 2]);
            vars[diversityKey] = demandVariable(node, "Diversity Factor at " + node.name, node.index === 0 ? "DF" : "DF_{" + node.index + "}", DIMENSIONS.DIMENSIONLESS, "dimless", ["diversity-factor", "Diversity factor", 3]);
        }
    }
    return Object.freeze(vars);
}

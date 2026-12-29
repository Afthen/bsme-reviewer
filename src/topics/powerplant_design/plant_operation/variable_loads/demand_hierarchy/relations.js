/**
 * Canonical equations for each level of an arbitrary electrical-demand hierarchy.
 */
import { defineRelation } from "@core/knowledge/relation_builder.js";
import { flattenDemandHierarchy } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import { demandDiversityKey, demandPeakKey, demandSumKey } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/schema.js";
const ROOT_SUM_ID = "eq_load_demand_sum__node0";
export function createDemandHierarchyRelations(root) {
    const { nodes } = flattenDemandHierarchy(root);
    const relations = [];
    const pushCompiled = (compiled) => {
        if (Array.isArray(compiled))
            relations.push(...compiled);
        else
            relations.push(compiled);
    };
    for (const node of nodes) {
        if (node.childIndexes.length === 0)
            continue;
        const sumKey = demandSumKey(node);
        const parentPeakKey = demandPeakKey(node);
        const diversityKey = demandDiversityKey(node);
        const childKeys = node.childIndexes.map(index => demandPeakKey(nodes[index]));
        const sumFormula = sumKey + " = " + childKeys.join(" + ");
        const sumTex = node.childIndexes.map(childIndex => {
            const child = nodes[childIndex];
            return child.index === 0 ? "P_{max}" : "P_{max," + child.index + "}";
        }).join(" + ");
        pushCompiled(defineRelation({
            id: "eq_load_demand_sum__node" + node.index,
            masteryId: "eq_load_demand_sum",
            name: "Sum of Individual Maximum Demands at " + node.name,
            canonicalTex: (node.index === 0 ? "P_{sum,max}" : "P_{sum," + node.index + "}") +
                " = " + sumTex,
            formula: sumFormula
        }));
        if (node.index > 0) {
            pushCompiled(defineRelation({
                id: "eq_load_demand_diversity__node" + node.index,
                masteryId: "eq_pe_df",
                name: "Diversity Factor at " + node.name,
                canonicalTex: "DF_{" + node.index + "}=\\frac{P_{sum," + node.index + "}}{P_{max," + node.index + "}}",
                formula: diversityKey + " = " + sumKey + " / " + parentPeakKey,
                derivation: {
                    title: "Compare the sum of child individual peaks with this node's coincident peak",
                    nodes: [
                        { id: "sum", equationId: "eq_load_demand_sum__node" + node.index },
                        { id: "diversity", equationId: "eq_load_demand_diversity__node" + node.index }
                    ],
                    edges: [{
                            from: "sum",
                            to: "diversity",
                            operation: "divide the sum of child maximum demands by the parent coincident maximum"
                        }]
                }
            }));
        }
    }
    if (!relations.some(relation => relation.id === ROOT_SUM_ID)) {
        throw new Error("The demand hierarchy root must have at least one child.");
    }
    return Object.freeze(relations);
}

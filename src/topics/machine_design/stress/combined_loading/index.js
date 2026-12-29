/**
 * src/topics/machine_design/stress/combined_loading/index.js
 * Combined Axial, Eccentric Bending & Torsion Loading Topic.
 */
import { COMBINED_LOADING_VARS_DB } from "@topics/machine_design/stress/combined_loading/schema.js";
import { COMBINED_LOADING_RELATIONS } from "@topics/machine_design/stress/combined_loading/relations.js";
import { createCombinedLoadingSystem } from "@topics/machine_design/stress/combined_loading/system.js";
export const combinedLoadingTopic = Object.freeze({
    id: "stress_combined_loading",
    title: "Combined Axial, Bending & Torsion",
    subject: "Machine Design",
    category: "Stress",
    noun: "circular bar under combined axial, bending, and torsional loads",
    varsDb: COMBINED_LOADING_VARS_DB,
    equations: COMBINED_LOADING_RELATIONS,
    createSystem: createCombinedLoadingSystem
});

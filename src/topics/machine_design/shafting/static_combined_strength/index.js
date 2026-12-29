/**
 * src/topics/machine_design/shafting/static_combined_strength/index.js
 */
import { SHAFT_STATIC_STRENGTH_VARS_DB } from "@topics/machine_design/shafting/static_combined_strength/schema.js";
import { SHAFT_STATIC_STRENGTH_RELATIONS } from "@topics/machine_design/shafting/static_combined_strength/relations.js";
import { createShaftStaticStrengthSystem } from "@topics/machine_design/shafting/static_combined_strength/system.js";
export const shaftStaticStrengthTopic = Object.freeze({
    id: "shafting_static_combined_strength",
    title: "Static Combined Strength & Hollow Sizing",
    subject: "Machine Design",
    category: "Shafting",
    noun: "combined-loaded transmission shaft",
    varsDb: SHAFT_STATIC_STRENGTH_VARS_DB,
    equations: SHAFT_STATIC_STRENGTH_RELATIONS,
    createSystem: createShaftStaticStrengthSystem
});

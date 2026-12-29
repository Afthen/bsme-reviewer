/**
 * src/topics/machine_design/shafting/fatigue_design/index.js
 */
import { SHAFT_FATIGUE_VARS_DB } from "@topics/machine_design/shafting/fatigue_design/schema.js";
import { SHAFT_FATIGUE_RELATIONS } from "@topics/machine_design/shafting/fatigue_design/relations.js";
import { createShaftFatigueSystem } from "@topics/machine_design/shafting/fatigue_design/system.js";
export const shaftFatigueDesignTopic = Object.freeze({
    id: "shafting_fatigue_design",
    title: "Rotating Shaft Fatigue & Stress Concentration",
    subject: "Machine Design",
    category: "Shafting",
    noun: "stepped rotating shaft under cyclic loading",
    varsDb: SHAFT_FATIGUE_VARS_DB,
    equations: SHAFT_FATIGUE_RELATIONS,
    createSystem: createShaftFatigueSystem
});

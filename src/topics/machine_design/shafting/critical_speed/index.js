/**
 * src/topics/machine_design/shafting/critical_speed/index.js
 */
import { SHAFT_CRITICAL_SPEED_VARS_DB } from "@topics/machine_design/shafting/critical_speed/schema.js";
import { SHAFT_CRITICAL_SPEED_RELATIONS } from "@topics/machine_design/shafting/critical_speed/relations.js";
import { createShaftCriticalSpeedSystem } from "@topics/machine_design/shafting/critical_speed/system.js";
export const shaftCriticalSpeedTopic = Object.freeze({
    id: "shafting_critical_speed",
    title: "Lateral Critical Speed & Whirling Unbalance",
    subject: "Machine Design",
    category: "Shafting",
    noun: "two-rotor shaft with combined and isolated static deflections",
    varsDb: SHAFT_CRITICAL_SPEED_VARS_DB,
    equations: SHAFT_CRITICAL_SPEED_RELATIONS,
    createSystem: createShaftCriticalSpeedSystem
});

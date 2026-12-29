/**
 * src/topics/machine_design/shafting/torsional_vibration/index.js
 */
import { SHAFT_TORSIONAL_VIB_VARS_DB } from "@topics/machine_design/shafting/torsional_vibration/schema.js";
import { SHAFT_TORSIONAL_VIB_RELATIONS } from "@topics/machine_design/shafting/torsional_vibration/relations.js";
import { createShaftTorsionalVibSystem } from "@topics/machine_design/shafting/torsional_vibration/system.js";
export const shaftTorsionalVibTopic = Object.freeze({
    id: "shafting_torsional_vibration",
    title: "Torsional Vibration & Multi-Rotor Dynamics",
    subject: "Machine Design",
    category: "Shafting",
    noun: "two-rotor stepped shaft with equivalent-shaft nodal coordinates",
    varsDb: SHAFT_TORSIONAL_VIB_VARS_DB,
    equations: SHAFT_TORSIONAL_VIB_RELATIONS,
    createSystem: createShaftTorsionalVibSystem
});

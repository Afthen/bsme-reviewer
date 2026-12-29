/**
 * src/topics/machine_design/shafting/asme_design/index.js
 */
import { SHAFT_ASME_VARS_DB } from "@topics/machine_design/shafting/asme_design/schema.js";
import { SHAFT_ASME_RELATIONS } from "@topics/machine_design/shafting/asme_design/relations.js";
import { createShaftAsmeSystem } from "@topics/machine_design/shafting/asme_design/system.js";
export const shaftAsmeDesignTopic = Object.freeze({
    id: "shafting_asme_design",
    title: "Legacy ASA B17C Transmission Shafting Method (1927)",
    subject: "Machine Design",
    category: "Shafting",
    noun: "transmission shaft designed by the historical ASA B17C method",
    varsDb: SHAFT_ASME_VARS_DB,
    equations: SHAFT_ASME_RELATIONS,
    createSystem: createShaftAsmeSystem
});

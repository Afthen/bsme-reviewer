import { SHAFT_POWER_LOADS_VARS_DB } from "@topics/machine_design/shafting/power_and_loads/schema.js";
import { SHAFT_POWER_LOADS_RELATIONS } from "@topics/machine_design/shafting/power_and_loads/relations.js";
import { createShaftPowerLoadsSystem } from "@topics/machine_design/shafting/power_and_loads/system.js";
export const shaftPowerLoadsTopic = Object.freeze({
    id: "shafting_power_and_loads",
    title: "Power, Transmission Loads & Bearing Reactions",
    subject: "Machine Design",
    category: "Shafting",
    noun: "rotating transmission shaft",
    varsDb: SHAFT_POWER_LOADS_VARS_DB,
    equations: SHAFT_POWER_LOADS_RELATIONS,
    createSystem: createShaftPowerLoadsSystem
});

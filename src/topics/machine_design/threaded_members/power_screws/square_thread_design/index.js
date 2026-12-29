/**
 * Classical square-thread power-screw mechanics (thread friction; no collar).
 */
import { SQUARE_POWER_SCREW_VARS_DB } from "@topics/machine_design/threaded_members/power_screws/square_thread_design/schema.js";
import { SQUARE_POWER_SCREW_RELATIONS } from "@topics/machine_design/threaded_members/power_screws/square_thread_design/relations.js";
import { createSquarePowerScrewSystem } from "@topics/machine_design/threaded_members/power_screws/square_thread_design/system.js";
export const squarePowerScrewTopic = Object.freeze({
    id: "threaded_power_screws_square",
    title: "Square-Thread Power Screws",
    subject: "Machine Design",
    category: "Threaded Members",
    categoryPath: Object.freeze(["Threaded Members", "Power Screws"]),
    noun: "square-thread power screw lifting an axial load",
    varsDb: SQUARE_POWER_SCREW_VARS_DB,
    equations: SQUARE_POWER_SCREW_RELATIONS,
    createSystem: createSquarePowerScrewSystem
});

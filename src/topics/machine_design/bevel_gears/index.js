import { BEVEL_GEAR_RELATIONS } from "@topics/machine_design/bevel_gears/relations.js";
import { BEVEL_GEAR_VARS_DB } from "@topics/machine_design/bevel_gears/schema.js";
import { createBevelGearSystem } from "@topics/machine_design/bevel_gears/system.js";
import { createBevelGearSpatialView } from "@topics/machine_design/bevel_gears/diagram.js";
export const bevelGearsTopic = Object.freeze({
    id: "bevel_gears",
    title: "Bevel Gears",
    subject: "Machine Design",
    noun: "straight bevel gear pair",
    varsDb: BEVEL_GEAR_VARS_DB,
    equations: BEVEL_GEAR_RELATIONS,
    createSystem: createBevelGearSystem,
    createSpatialView: createBevelGearSpatialView
});

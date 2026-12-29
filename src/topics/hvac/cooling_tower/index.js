import { TOWER_VARS_DB } from "@topics/hvac/cooling_tower/schema.js";
import { COOLING_TOWER_RELATIONS } from "@topics/hvac/cooling_tower/relations.js";
import { createCoolingTowerSystem } from "@topics/hvac/cooling_tower/system.js";
export const coolingTowerTopic = Object.freeze({
    id: "hvac_cooling_tower",
    title: "Cooling Towers",
    subject: "Air Conditioning",
    noun: "induced draft cooling tower",
    varsDb: TOWER_VARS_DB,
    equations: COOLING_TOWER_RELATIONS,
    createSystem: createCoolingTowerSystem
});

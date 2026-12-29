import { MIXED_AIR_VARS_DB } from "@topics/hvac/air_handling/outside_air_with_return/schema.js";
import { MIXED_AIR_RELATIONS } from "@topics/hvac/air_handling/outside_air_with_return/relations.js";
import { createMixedAirSystem } from "@topics/hvac/air_handling/outside_air_with_return/system.js";
export const mixedAirTopic = Object.freeze({
    id: "hvac_mixed_air",
    title: "Outside Air with Return",
    subject: "Air Conditioning",
    category: "Air Handling",
    noun: "mixed air handling unit",
    varsDb: MIXED_AIR_VARS_DB,
    equations: MIXED_AIR_RELATIONS,
    createSystem: createMixedAirSystem,
});

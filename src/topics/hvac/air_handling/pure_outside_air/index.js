import { PURE_AIR_VARS_DB } from "@topics/hvac/air_handling/pure_outside_air/schema.js";
import { PURE_AIR_RELATIONS } from "@topics/hvac/air_handling/pure_outside_air/relations.js";
import { createPureAirSystem } from "@topics/hvac/air_handling/pure_outside_air/system.js";
export const pureOutsideAirTopic = Object.freeze({
    id: "hvac_pure_outside_air",
    title: "Pure Outside Air",
    subject: "Air Conditioning",
    category: "Air Handling",
    noun: "100% outside air conditioning system",
    varsDb: PURE_AIR_VARS_DB,
    equations: PURE_AIR_RELATIONS,
    createSystem: createPureAirSystem,
});

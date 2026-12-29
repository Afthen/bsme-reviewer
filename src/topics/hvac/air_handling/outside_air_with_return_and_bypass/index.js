import { BYPASS_AIR_VARS_DB } from "@topics/hvac/air_handling/outside_air_with_return_and_bypass/schema.js";
import { BYPASS_AIR_RELATIONS } from "@topics/hvac/air_handling/outside_air_with_return_and_bypass/relations.js";
import { createBypassAirSystem } from "@topics/hvac/air_handling/outside_air_with_return_and_bypass/system.js";
export const bypassAirTopic = Object.freeze({
    id: "hvac_bypass_air",
    title: "Coil with Bypass",
    subject: "Air Conditioning",
    category: "Air Handling",
    noun: "cooling coil with bypass factor",
    varsDb: BYPASS_AIR_VARS_DB,
    equations: BYPASS_AIR_RELATIONS,
    createSystem: createBypassAirSystem,
});

/**
 * Topic manifest for Industrial / Air Dryers under Air Conditioning.
 */
import { DRYER_VARS_DB } from "@topics/hvac/dryers/schema.js";
import { DRYER_RELATIONS } from "@topics/hvac/dryers/relations.js";
import { createDryerSystem } from "@topics/hvac/dryers/system.js";
export const dryersTopic = Object.freeze({
    id: "hvac_dryers",
    title: "Dryers",
    subject: "Air Conditioning",
    category: null,
    noun: "adiabatic air dryer",
    varsDb: DRYER_VARS_DB,
    equations: DRYER_RELATIONS,
    createSystem: createDryerSystem
});

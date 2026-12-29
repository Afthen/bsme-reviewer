import { AIR_PROPERTIES_VARS_DB } from "@topics/hvac/air_properties/schema.js";
import { AIR_PROPERTIES_RELATIONS } from "@topics/hvac/air_properties/relations.js";
import { createAirPropertiesSystem } from "@topics/hvac/air_properties/system.js";
export const airPropertiesTopic = Object.freeze({
    id: "hvac_air_properties",
    title: "Air Properties",
    subject: "Air Conditioning",
    category: null, // Sits directly under Air Conditioning folder alongside Air Handling
    noun: "psychrometric moist air sample",
    varsDb: AIR_PROPERTIES_VARS_DB,
    equations: AIR_PROPERTIES_RELATIONS,
    createSystem: createAirPropertiesSystem
});

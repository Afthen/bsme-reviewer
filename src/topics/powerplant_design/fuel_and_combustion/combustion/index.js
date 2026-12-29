/**
 * Canonical topic leaf for fuel stoichiometry and combustion-product analysis.
 */
import { COMBUSTION_VARS_DB } from "@topics/powerplant_design/fuel_and_combustion/combustion/schema.js";
import { COMBUSTION_RELATIONS } from "@topics/powerplant_design/fuel_and_combustion/combustion/relations.js";
import { createCombustionSystem } from "@topics/powerplant_design/fuel_and_combustion/combustion/system.js";
import { createCombustionRecursiveSpatialView } from "@topics/powerplant_design/fuel_and_combustion/combustion/spatial_composition.js";
export const combustionTopic = Object.freeze({
    id: "powerplant_design_combustion",
    title: "Combustion Stoichiometry and Flue-Gas Analysis",
    subject: "Powerplant Design",
    category: "Fuel and Combustion",
    categoryPath: Object.freeze(["Fuel and Combustion"]),
    noun: "fuel combustion process",
    varsDb: COMBUSTION_VARS_DB,
    equations: COMBUSTION_RELATIONS,
    createSystem: createCombustionSystem,
    createSpatialView: createCombustionRecursiveSpatialView
});

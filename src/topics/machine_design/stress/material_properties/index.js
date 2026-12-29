/**
 * src/topics/machine_design/stress/material_properties/index.js
 * Material Properties & Elastic Constants Topic.
 */
import { MATERIAL_PROPERTIES_VARS_DB } from "@topics/machine_design/stress/material_properties/schema.js";
import { MATERIAL_PROPERTIES_RELATIONS } from "@topics/machine_design/stress/material_properties/relations.js";
import { createMaterialPropertiesSystem } from "@topics/machine_design/stress/material_properties/system.js";
export const materialPropertiesTopic = Object.freeze({
    id: "stress_material_properties",
    title: "Material Properties & Elastic Constants",
    subject: "Machine Design",
    category: "Stress",
    noun: "cylindrical tensile test specimen",
    varsDb: MATERIAL_PROPERTIES_VARS_DB,
    equations: MATERIAL_PROPERTIES_RELATIONS,
    createSystem: createMaterialPropertiesSystem
});

import { MACHINING_PARAMETERS_VARS_DB } from "./schema.js";
import { MACHINING_PARAMETERS_RELATIONS } from "./relations.js";
import { createMachiningParametersSystem } from "./system.js";
export const machiningParametersTopic = Object.freeze({
    id: "manufacturing_machining_parameters", title: "Machining Time and Material Removal", subject: "Manufacturing Engineering",
    category: "Machining", categoryPath: Object.freeze(["Machining"]),
    noun: "constant-feed machining pass with a rectangular chip cross-section",
    modelClassification: "synthetic-teaching-model", empiricalValidation: false,
    modelAssumptions: Object.freeze([
        "The cut is a straight pass at constant linear feed rate, depth and effective cutting width.",
        "Approach, overtravel, tool changes, tool wear, chip compression and machine acceleration are excluded.",
        "The material removal rate uses the ideal rectangular chip-section approximation MRR = feed rate times depth times width."
    ]),
    varsDb: MACHINING_PARAMETERS_VARS_DB, equations: MACHINING_PARAMETERS_RELATIONS, createSystem: createMachiningParametersSystem
});

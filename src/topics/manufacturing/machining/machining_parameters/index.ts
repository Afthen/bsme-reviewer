import { MACHINING_PARAMETERS_VARS_DB } from "@topics/manufacturing/machining/machining_parameters/schema.js";
import { MACHINING_PARAMETERS_RELATIONS } from "@topics/manufacturing/machining/machining_parameters/relations.js";
import { createMachiningParametersSystem } from "@topics/manufacturing/machining/machining_parameters/system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const machiningParametersTopic=Object.freeze({
 id:"manufacturing_machining_parameters",title:"Machining Time and Material Removal",subject:"Manufacturing Engineering",
 category:"Machining",categoryPath:Object.freeze(["Machining"]),
 noun:"constant-feed machining pass with a rectangular chip cross-section",
 modelClassification:"synthetic-teaching-model",empiricalValidation:false,
 sources:Object.freeze(["Groover, M. P. (2016). Fundamentals of Modern Manufacturing (6th ed.). Wiley.","Kalpakjian, S., & Schmid, S. R. (2014). Manufacturing Engineering and Technology (7th ed.). Pearson."]),
 modelAssumptions:Object.freeze([
  "The cut is a straight pass at constant linear feed rate, depth and effective cutting width.",
  "Approach, overtravel, tool changes, tool wear, chip compression and machine acceleration are excluded.",
  "The material removal rate uses the ideal rectangular chip-section approximation MRR = feed rate times depth times width."
 ]),
 varsDb:MACHINING_PARAMETERS_VARS_DB,equations:MACHINING_PARAMETERS_RELATIONS,createSystem:createMachiningParametersSystem
} satisfies TopicDescriptor<ReturnType<typeof createMachiningParametersSystem>>);

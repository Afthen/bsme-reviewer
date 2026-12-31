import { CIRCLE_GENERAL_VARS_DB } from "./schema.js";
import { CIRCLE_GENERAL_RELATIONS } from "./relations.js";
import { createCircleGeneralSystem } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const circleGeneralTopic=Object.freeze({
 id:"mathematics_circle_general",title:"Circle General Form",subject:"Mathematics",
 category:"Mathematics",categoryPath:["Mathematics"],
 noun:"coordinates and parameters of a circle in general form",
 modelClassification:"synthetic-teaching-model",empiricalValidation:false,
 sources:Object.freeze(["OpenStax, Algebra and Trigonometry 2e, analytic geometry chapter"]),
 modelAssumptions:Object.freeze(["The general form of a circle is x^2 + y^2 + Ax + Cy + F = 0; the center is (-A/2, -C/2) and the radius is sqrt(A^2/4 + C^2/4 - F); the radius must be positive for a real circle."]),
 varsDb:CIRCLE_GENERAL_VARS_DB,equations:CIRCLE_GENERAL_RELATIONS,createSystem:createCircleGeneralSystem
} satisfies TopicDescriptor<ReturnType<typeof createCircleGeneralSystem>>);
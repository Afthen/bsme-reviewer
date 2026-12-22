import { MACHINING_PARAMETERS_VARS_DB } from "./schema.js";
import { MACHINING_PARAMETERS_RELATIONS } from "./relations.js";
import { createMachiningParametersSystem } from "./system.js";
import type { TopicVariableDefinition } from "../../../../../types/engineering.js";
import type { CompiledRelation } from "../../../../core/relation_builder.js";
import type { ProjectedTopicSystem, TopicSystem } from "../../../../core/topic_system_projection.js";
interface MachiningParametersTopicDefinition {
 readonly id:string;readonly title:string;readonly subject:string;readonly category:string;readonly categoryPath:readonly string[];
 readonly noun:string;readonly modelClassification:"synthetic-teaching-model";readonly empiricalValidation:false;
 readonly modelAssumptions:readonly string[];readonly varsDb:Readonly<Record<string,TopicVariableDefinition>>;
 readonly equations:readonly (CompiledRelation | CompiledRelation[])[];
 readonly createSystem:(options?:{readonly sys?:TopicSystem;readonly rng?:()=>number})=>ProjectedTopicSystem;
}
export const machiningParametersTopic=Object.freeze({
 id:"manufacturing_machining_parameters",title:"Machining Time and Material Removal",subject:"Manufacturing Engineering",
 category:"Machining",categoryPath:Object.freeze(["Machining"]),
 noun:"constant-feed machining pass with a rectangular chip cross-section",
 modelClassification:"synthetic-teaching-model",empiricalValidation:false,
 modelAssumptions:Object.freeze([
  "The cut is a straight pass at constant linear feed rate, depth and effective cutting width.",
  "Approach, overtravel, tool changes, tool wear, chip compression and machine acceleration are excluded.",
  "The material removal rate uses the ideal rectangular chip-section approximation MRR = feed rate times depth times width."
 ]),
 varsDb:MACHINING_PARAMETERS_VARS_DB,equations:MACHINING_PARAMETERS_RELATIONS,createSystem:createMachiningParametersSystem
} satisfies MachiningParametersTopicDefinition);

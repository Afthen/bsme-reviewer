import { PIPING_HYDRAULICS_VARS_DB } from "./schema.js";
import { PIPING_HYDRAULICS_RELATIONS } from "./relations.js";
import { createPipingHydraulicsSystem } from "./system.js";
import type { TopicVariableDefinition } from "../../../../../types/engineering.js";
import type { CompiledRelation } from "../../../../core/relation_builder.js";
import type { ProjectedTopicSystem, TopicSystem } from "../../../../core/topic_system_projection.js";
interface PipingHydraulicsTopicDefinition {
 readonly id:string; readonly title:string; readonly subject:string; readonly category:string; readonly categoryPath:readonly string[];
 readonly noun:string; readonly modelClassification:"synthetic-teaching-model"; readonly empiricalValidation:false;
 readonly modelAssumptions:readonly string[]; readonly varsDb:Readonly<Record<string,TopicVariableDefinition>>;
 readonly equations:readonly (CompiledRelation | CompiledRelation[])[];
 readonly createSystem:(options?:{readonly sys?:TopicSystem;readonly rng?:()=>number})=>ProjectedTopicSystem;
}
export const pipingHydraulicsTopic=Object.freeze({
 id:"powerplant_design_piping_hydraulics",title:"Power Plant Piping Hydraulics",subject:"Powerplant Design",
 category:"Piping",categoryPath:Object.freeze(["Piping"]),
 noun:"pressurized water distribution line supplying a power-plant auxiliary system",
 modelClassification:"synthetic-teaching-model",empiricalValidation:false,
 modelAssumptions:Object.freeze([
  "Water properties are held at rho = 998.2 kg/m^3 and mu = 0.001002 Pa*s, representative of liquid water near 20°C.",
  "The Darcy friction factor uses the explicit Swamee-Jain turbulent-flow approximation for commercial steel roughness.",
  "The flow is steady, incompressible and fully developed; pipe diameter is constant and elevation change is excluded.",
  "Minor losses are represented by one combined K value; pump input power is hydraulic duty divided by pump efficiency."
 ]),
 varsDb:PIPING_HYDRAULICS_VARS_DB,equations:PIPING_HYDRAULICS_RELATIONS,createSystem:createPipingHydraulicsSystem
} satisfies PipingHydraulicsTopicDefinition);

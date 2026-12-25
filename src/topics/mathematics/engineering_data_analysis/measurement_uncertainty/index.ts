import { MEASUREMENT_UNCERTAINTY_VARS_DB } from "./schema.js";
import { MEASUREMENT_UNCERTAINTY_RELATIONS } from "./relations.js";
import { createMeasurementUncertaintySystem } from "./system.js";
import type { TopicVariableDefinition } from "../../../../../types/engineering.js";
import type { CompiledRelation } from "../../../../core/relation_builder.js";
import type { ProjectedTopicSystem, TopicSystem } from "../../../../core/topic_system_projection.js";
interface MeasurementTopicDefinition {readonly id:string;readonly title:string;readonly subject:string;readonly category:string;readonly categoryPath:readonly string[];readonly noun:string;readonly modelClassification:"synthetic-teaching-model";readonly empiricalValidation:false;readonly modelAssumptions:readonly string[];readonly varsDb:Readonly<Record<string,TopicVariableDefinition>>;readonly equations:readonly (CompiledRelation | CompiledRelation[])[];readonly createSystem:(options?:{readonly sys?:TopicSystem;readonly rng?:()=>number})=>ProjectedTopicSystem;}
export const measurementUncertaintyTopic=Object.freeze({
 id:"mathematics_measurement_uncertainty",title:"Engineering Measurement Error and Uncertainty",subject:"Mathematics",
 category:"Engineering Data Analysis",categoryPath:Object.freeze(["Engineering Data Analysis"]),
 noun:"three repeated dimensional measurements compared with a calibrated reference dimension",
 modelClassification:"synthetic-teaching-model",empiricalValidation:false,
 modelAssumptions:Object.freeze(["The three synthetic readings are equally spaced around their mean; this makes the sample-standard-deviation oracle explicit.","Expanded uncertainty uses the stated coverage factor k = 2; no unreported probability distribution is inferred.","Bias is signed relative to the reference dimension; percentage bias and coefficient of variation are ratios."]),
 varsDb:MEASUREMENT_UNCERTAINTY_VARS_DB,equations:MEASUREMENT_UNCERTAINTY_RELATIONS,createSystem:createMeasurementUncertaintySystem
} satisfies MeasurementTopicDefinition);

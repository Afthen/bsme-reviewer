import { CASH_FLOW_VARS_DB } from "./schema.js";
import { CASH_FLOW_RELATIONS } from "./relations.js";
import { createCashFlowSystem } from "./system.js";
import type { TopicVariableDefinition } from "../../../../../types/engineering.js";
import type { CompiledRelation } from "../../../../core/relation_builder.js";
import type { ProjectedTopicSystem, TopicSystem } from "../../../../core/topic_system_projection.js";
interface CashFlowTopicDefinition {readonly id:string;readonly title:string;readonly subject:string;readonly category:string;readonly categoryPath:readonly string[];readonly noun:string;readonly modelClassification:"synthetic-teaching-model";readonly empiricalValidation:false;readonly modelAssumptions:readonly string[];readonly varsDb:Readonly<Record<string,TopicVariableDefinition>>;readonly equations:readonly (CompiledRelation | CompiledRelation[])[];readonly createSystem:(options?:{readonly sys?:TopicSystem;readonly rng?:()=>number})=>ProjectedTopicSystem;}
export const cashFlowEquivalenceTopic=Object.freeze({
 id:"engineering_economics_cash_flow_equivalence",title:"Engineering Economics: Cash-Flow Equivalence",subject:"Engineering Economics",
 category:"Project Analysis",categoryPath:Object.freeze(["Project Analysis"]),
 noun:"capital investment with annual effective interest, salvage value and present-worth benefit estimate",
 modelClassification:"synthetic-teaching-model",empiricalValidation:false,
 modelAssumptions:Object.freeze(["Interest is effective per year with end-of-year compounding.","The annual equivalent is an end-of-year uniform capital-recovery series.","Depreciation is straight-line from initial cost to salvage over the stated service life.","Benefits are already expressed as present worth; taxes, inflation, financing and risk adjustments are excluded.","All monetary amounts use PHP; no foreign-exchange conversion is implied."]),
 varsDb:CASH_FLOW_VARS_DB,equations:CASH_FLOW_RELATIONS,createSystem:createCashFlowSystem
} satisfies CashFlowTopicDefinition);

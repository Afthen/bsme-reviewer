import { CASH_FLOW_VARS_DB } from "@topics/engineering_economics/project_analysis/cash_flow_equivalence/schema.js";
import { CASH_FLOW_RELATIONS } from "@topics/engineering_economics/project_analysis/cash_flow_equivalence/relations.js";
import { createCashFlowSystem } from "@topics/engineering_economics/project_analysis/cash_flow_equivalence/system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const cashFlowEquivalenceTopic=Object.freeze({
 id:"engineering_economics_cash_flow_equivalence",title:"Engineering Economics: Cash-Flow Equivalence",subject:"Engineering Economics",
 category:"Project Analysis",categoryPath:Object.freeze(["Project Analysis"]),
 noun:"capital investment with annual effective interest, salvage value and present-worth benefit estimate",
 modelClassification:"synthetic-teaching-model",empiricalValidation:false,
 sources:Object.freeze(["Blank, L. T., & Tarquin, A. J. (2018). Engineering Economy (8th ed.). McGraw-Hill Education."]),
 modelAssumptions:Object.freeze(["Interest is effective per year with end-of-year compounding.","The annual equivalent is an end-of-year uniform capital-recovery series.","Depreciation is straight-line from initial cost to salvage over the stated service life.","Benefits are already expressed as present worth; taxes, inflation, financing and risk adjustments are excluded.","All monetary amounts use PHP; no foreign-exchange conversion is implied."]),
 varsDb:CASH_FLOW_VARS_DB,equations:CASH_FLOW_RELATIONS,createSystem:createCashFlowSystem
} satisfies TopicDescriptor<ReturnType<typeof createCashFlowSystem>>);

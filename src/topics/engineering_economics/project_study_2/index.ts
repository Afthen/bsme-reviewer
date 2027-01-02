import { PROJECT_STUDY_2_VARS_DB } from "./schema.js";
import { PROJECT_STUDY_2_RELATIONS } from "./relations.js";
import { createProjectStudy2System } from "./system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const projectStudy2Topic=Object.freeze({
 id:"engineering_economics_project_study_2",title:"Engineering Economics: Project Study 2",subject:"Engineering Economics",
 category:"Project Analysis",categoryPath:Object.freeze(["Project Analysis"]),
 noun:"feasibility study with market demand, project cost, equipment scaling and financial evaluation",
 modelClassification:"synthetic-teaching-model",empiricalValidation:false,
 sources:Object.freeze(["Blank, L. T., & Tarquin, A. J. (2018). Engineering Economy (8th ed.). McGraw-Hill Education."]),
 modelAssumptions:Object.freeze(["All monetary amounts use PHP.","Interest is effective per year with end-of-year compounding.","Required units are not imposed on exact definitions."]),
 varsDb:PROJECT_STUDY_2_VARS_DB,equations:PROJECT_STUDY_2_RELATIONS,createSystem:createProjectStudy2System
} satisfies TopicDescriptor<ReturnType<typeof createProjectStudy2System>>);

import { MEASUREMENT_UNCERTAINTY_VARS_DB } from "@topics/mathematics/engineering_data_analysis/measurement_uncertainty/schema.js";
import { MEASUREMENT_UNCERTAINTY_RELATIONS } from "@topics/mathematics/engineering_data_analysis/measurement_uncertainty/relations.js";
import { createMeasurementUncertaintySystem } from "@topics/mathematics/engineering_data_analysis/measurement_uncertainty/system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const measurementUncertaintyTopic=Object.freeze({
 id:"mathematics_measurement_uncertainty",title:"Engineering Measurement Error and Uncertainty",subject:"Mathematics",
 category:"Engineering Data Analysis",categoryPath:Object.freeze(["Engineering Data Analysis"]),
 noun:"three repeated dimensional measurements compared with a calibrated reference dimension",
 modelClassification:"synthetic-teaching-model",empiricalValidation:false,
 sources:Object.freeze(["JCGM 100:2008. Evaluation of measurement data — Guide to the expression of uncertainty in measurement.","Taylor, B. N., & Kuyatt, C. E. (1994). NIST Technical Note 1297."]),
 modelAssumptions:Object.freeze(["The three synthetic readings are equally spaced around their mean; this makes the sample-standard-deviation oracle explicit.","Expanded uncertainty uses the stated coverage factor k = 2; no unreported probability distribution is inferred.","Bias is signed relative to the reference dimension; percentage bias and coefficient of variation are ratios."]),
 varsDb:MEASUREMENT_UNCERTAINTY_VARS_DB,equations:MEASUREMENT_UNCERTAINTY_RELATIONS,createSystem:createMeasurementUncertaintySystem
} satisfies TopicDescriptor<ReturnType<typeof createMeasurementUncertaintySystem>>);

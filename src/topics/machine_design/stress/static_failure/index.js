/**
 * src/topics/machine_design/stress/static_failure/index.js
 * Static Failure Theories & Allowable Stress Design Topic.
 */
import { STATIC_FAILURE_VARS_DB } from "@topics/machine_design/stress/static_failure/schema.js";
import { STATIC_FAILURE_RELATIONS } from "@topics/machine_design/stress/static_failure/relations.js";
import { createStaticFailureSystem } from "@topics/machine_design/stress/static_failure/system.js";
export const staticFailureTopic = Object.freeze({
    id: "stress_static_failure",
    title: "Static Failure Theories & Design",
    subject: "Machine Design",
    category: "Stress",
    noun: "biaxially stressed structural component",
    varsDb: STATIC_FAILURE_VARS_DB,
    equations: STATIC_FAILURE_RELATIONS,
    createSystem: createStaticFailureSystem
});

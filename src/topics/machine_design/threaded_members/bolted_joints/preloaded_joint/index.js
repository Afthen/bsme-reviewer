/**
 * Axially loaded preloaded threaded fastener joint.
 */
import { PRELOADED_JOINT_VARS_DB } from "./schema.js";
import { PRELOADED_JOINT_RELATIONS } from "./relations.js";
import { createPreloadedJointSystem } from "./system.js";
export const preloadedJointTopic = Object.freeze({
    id: "threaded_bolted_joints_preload",
    title: "Preloaded Bolted Joints",
    subject: "Machine Design",
    category: "Threaded Members",
    categoryPath: Object.freeze(["Threaded Members", "Bolted Joints"]),
    noun: "preloaded bolted joint under an external axial tensile load",
    varsDb: PRELOADED_JOINT_VARS_DB,
    equations: PRELOADED_JOINT_RELATIONS,
    createSystem: createPreloadedJointSystem
});

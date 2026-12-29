/**
 * Single Hooke's joint kinematics at a fixed operating angle.
 */
import { UNIVERSAL_JOINT_VARS_DB } from "@topics/machine_design/couplings/flexible/kinematic_joints/single_cardan_joint/schema.js";
import { UNIVERSAL_JOINT_RELATIONS } from "@topics/machine_design/couplings/flexible/kinematic_joints/single_cardan_joint/relations.js";
import { createUniversalJointSystem } from "@topics/machine_design/couplings/flexible/kinematic_joints/single_cardan_joint/system.js";
export const universalJointTopic = Object.freeze({
    id: "couplings_flexible_universal_joint",
    title: "Universal (Hooke's) Joint Kinematics",
    subject: "Machine Design",
    category: "Couplings",
    categoryPath: Object.freeze(["Couplings", "Flexible", "Kinematic Joints"]),
    noun: "single Cardan universal joint",
    varsDb: UNIVERSAL_JOINT_VARS_DB,
    equations: UNIVERSAL_JOINT_RELATIONS,
    createSystem: createUniversalJointSystem
});

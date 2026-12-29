/**
 * src/topics/machine_design/stress/transformation_mohr/index.js
 * Plane & 3D Stress Transformation (Mohr's Circle) Topic.
 */
import { TRANSFORMATION_MOHR_VARS_DB } from "@topics/machine_design/stress/transformation_mohr/schema.js";
import { TRANSFORMATION_MOHR_RELATIONS } from "@topics/machine_design/stress/transformation_mohr/relations.js";
import { createTransformationMohrSystem } from "@topics/machine_design/stress/transformation_mohr/system.js";
export const transformationMohrTopic = Object.freeze({
    id: "stress_transformation_mohr",
    title: "Stress Transformation & Mohr's Circle",
    subject: "Machine Design",
    category: "Stress",
    noun: "three-dimensional stress element",
    varsDb: TRANSFORMATION_MOHR_VARS_DB,
    equations: TRANSFORMATION_MOHR_RELATIONS,
    createSystem: createTransformationMohrSystem
});

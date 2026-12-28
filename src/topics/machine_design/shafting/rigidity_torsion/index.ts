import type { TopicApplicationReferenceCapability, TopicDescriptor } from "../../../../../types/topic.js";
import { SHAFT_RIGIDITY_TORSION_VARS_DB } from "./schema.js";
import { SHAFT_RIGIDITY_TORSION_RELATIONS } from "./relations.js";
import {
  createShaftRigidityTorsionSystem,
  SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE
} from "./system.js";

interface ShaftRigidityTorsionTopicDescriptor extends TopicDescriptor<
  ReturnType<typeof createShaftRigidityTorsionSystem>,
  Parameters<typeof createShaftRigidityTorsionSystem>[0],
  typeof SHAFT_RIGIDITY_TORSION_RELATIONS
>, TopicApplicationReferenceCapability<typeof SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE> {}

export const shaftRigidityTorsionTopic = Object.freeze({
  id: "shafting_rigidity_torsion",
  title: "Torsional Rigidity & Stepped Shaft Twist",
  subject: "Machine Design",
  category: "Shafting",
  noun: "stepped power-transmitting shaft",
  varsDb: SHAFT_RIGIDITY_TORSION_VARS_DB,
  equations: SHAFT_RIGIDITY_TORSION_RELATIONS,
  applicationReference: SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE,
  createSystem: createShaftRigidityTorsionSystem
}) satisfies ShaftRigidityTorsionTopicDescriptor;

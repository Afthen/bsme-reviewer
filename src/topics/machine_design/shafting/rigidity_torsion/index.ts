import { SHAFT_RIGIDITY_TORSION_VARS_DB } from "@topics/machine_design/shafting/rigidity_torsion/schema.js";
import { SHAFT_RIGIDITY_TORSION_RELATIONS } from "@topics/machine_design/shafting/rigidity_torsion/relations.js";
import {
  createShaftRigidityTorsionSystem,
  SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE
} from "@topics/machine_design/shafting/rigidity_torsion/system.js";

interface ShaftRigidityTorsionTopicDescriptor {
  readonly id: "shafting_rigidity_torsion";
  readonly title: string;
  readonly subject: string;
  readonly category: string;
  readonly noun: string;
  readonly varsDb: typeof SHAFT_RIGIDITY_TORSION_VARS_DB;
  readonly equations: typeof SHAFT_RIGIDITY_TORSION_RELATIONS;
  readonly applicationReference: typeof SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE;
  readonly createSystem: typeof createShaftRigidityTorsionSystem;
}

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

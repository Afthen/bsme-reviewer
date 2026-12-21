/**
 * src/topics/machine_design/shafting/rigidity_torsion/index.js
 */

import { SHAFT_RIGIDITY_TORSION_VARS_DB } from "./schema.js";
import { SHAFT_RIGIDITY_TORSION_RELATIONS } from "./relations.js";
import { createShaftRigidityTorsionSystem, SHAFT_APPLICATION_ALLOWABLE_STRESS_REFERENCE } from "./system.js";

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
});

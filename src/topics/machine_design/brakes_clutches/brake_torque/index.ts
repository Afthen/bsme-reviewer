import { BRAKES_CLUTCHES_BRAKE_TORQUE_VARS_DB } from "./schema.js";
import { BRAKES_CLUTCHES_BRAKE_TORQUE_RELATIONS } from "./relations.js";
import { createBrakesClutchesBrakeTorqueSystem } from "./system.js";
export const brakesClutchesBrakeTorqueTopic = Object.freeze({
  id: "brakes_clutches_brake_torque",
  title: "Brake Lining Torque",
  subject: "Machine Design",
  category: "Brakes and Clutches",
  categoryPath: Object.freeze(["Brakes and Clutches"]),
  noun: "band brake with worn lining",
  varsDb: BRAKES_CLUTCHES_BRAKE_TORQUE_VARS_DB,
  equations: BRAKES_CLUTCHES_BRAKE_TORQUE_RELATIONS,
  createSystem: createBrakesClutchesBrakeTorqueSystem
});

import { BRAKES_CLUTCHES_CLUTCH_TORQUE_VARS_DB } from "./schema.js";
import { BRAKES_CLUTCHES_CLUTCH_TORQUE_RELATIONS } from "./relations.js";
import { createBrakesClutchesClutchTorqueSystem } from "./system.js";
export const brakesClutchesClutchTorqueTopic = Object.freeze({
  id: "brakes_clutches_clutch_torque",
  title: "Clutch Torque Capacity",
  subject: "Machine Design",
  category: "Brakes and Clutches",
  categoryPath: Object.freeze(["Brakes and Clutches"]),
  noun: "disc clutch with uniform pressure",
  varsDb: BRAKES_CLUTCHES_CLUTCH_TORQUE_VARS_DB,
  equations: BRAKES_CLUTCHES_CLUTCH_TORQUE_RELATIONS,
  createSystem: createBrakesClutchesClutchTorqueSystem
});

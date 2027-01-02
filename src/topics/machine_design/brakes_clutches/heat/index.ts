import { BRAKES_CLUTCHES_HEAT_VARS_DB } from "./schema.js";
import { BRAKES_CLUTCHES_HEAT_RELATIONS } from "./relations.js";
import { createBrakesClutchesHeatSystem } from "./system.js";
export const brakesClutchesHeatTopic = Object.freeze({
  id: "brakes_clutches_heat",
  title: "Brake Energy and Heat Rate",
  subject: "Machine Design",
  category: "Brakes and Clutches",
  categoryPath: Object.freeze(["Brakes and Clutches"]),
  noun: "braking system stopping a rotating mass",
  varsDb: BRAKES_CLUTCHES_HEAT_VARS_DB,
  equations: BRAKES_CLUTCHES_HEAT_RELATIONS,
  createSystem: createBrakesClutchesHeatSystem
});

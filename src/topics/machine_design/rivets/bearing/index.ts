import { RIVETS_BEARING_VARS_DB } from "./schema.js";
import { RIVETS_BEARING_RELATIONS } from "./relations.js";
import { createRivetsBearingSystem } from "./system.js";
export const rivetsBearingTopic = Object.freeze({
  id: "rivets_bearing",
  title: "Rivet Bearing Stress",
  subject: "Machine Design",
  category: "Rivets",
  categoryPath: Object.freeze(["Rivets"]),
  noun: "riveted joint bearing check",
  varsDb: RIVETS_BEARING_VARS_DB,
  equations: RIVETS_BEARING_RELATIONS,
  createSystem: createRivetsBearingSystem
});

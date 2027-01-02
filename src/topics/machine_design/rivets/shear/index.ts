import { RIVETS_SHEAR_VARS_DB } from "./schema.js";
import { RIVETS_SHEAR_RELATIONS } from "./relations.js";
import { createRivetsShearSystem } from "./system.js";
export const rivetsShearTopic = Object.freeze({
  id: "rivets_shear",
  title: "Rivet Shear",
  subject: "Machine Design",
  category: "Rivets",
  categoryPath: Object.freeze(["Rivets"]),
  noun: "riveted lap joint in shear",
  varsDb: RIVETS_SHEAR_VARS_DB,
  equations: RIVETS_SHEAR_RELATIONS,
  createSystem: createRivetsShearSystem
});

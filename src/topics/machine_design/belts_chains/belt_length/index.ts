import { BELTS_CHAINS_BELT_LENGTH_VARS_DB } from "./schema.js";
import { BELTS_CHAINS_BELT_LENGTH_RELATIONS } from "./relations.js";
import { createBeltsChainsBeltLengthSystem } from "./system.js";
export const beltsChainsBeltLengthTopic = Object.freeze({
  id: "belts_chains_belt_length",
  title: "Belt Length and Contact Angle",
  subject: "Machine Design",
  category: "Belts and Chains",
  categoryPath: Object.freeze(["Belts and Chains"]),
  noun: "open belt drive between two pulleys",
  varsDb: BELTS_CHAINS_BELT_LENGTH_VARS_DB,
  equations: BELTS_CHAINS_BELT_LENGTH_RELATIONS,
  createSystem: createBeltsChainsBeltLengthSystem
});

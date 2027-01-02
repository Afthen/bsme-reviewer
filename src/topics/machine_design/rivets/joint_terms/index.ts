import { RIVETS_JOINT_TERMS_VARS_DB } from "./schema.js";
import { RIVETS_JOINT_TERMS_RELATIONS } from "./relations.js";
import { createRivetsJointTermsSystem } from "./system.js";
export const rivetsJointTermsTopic = Object.freeze({
  id: "rivets_joint_terms",
  title: "Riveted Joint Terms and Efficiency",
  subject: "Machine Design",
  category: "Rivets",
  categoryPath: Object.freeze(["Rivets"]),
  noun: "riveted joint efficiency",
  varsDb: RIVETS_JOINT_TERMS_VARS_DB,
  equations: RIVETS_JOINT_TERMS_RELATIONS,
  createSystem: createRivetsJointTermsSystem
});

import { MELAWSRA8495PRACTICE_VARS_DB } from "./schema.js";
import { MELAWSRA8495PRACTICE_RELATIONS } from "./relations.js";
import { createMeLawsRa8495PracticeSystem } from "./system.js";
export const me_laws_ra8495_practiceTopic = Object.freeze({
  id: "me_laws_ra8495_practice",
  title: "RA 8495 Practice Terms",
  subject: "ME Laws",
  category: null,
  categoryPath: Object.freeze([]),
  varsDb: MELAWSRA8495PRACTICE_VARS_DB,
  equations: MELAWSRA8495PRACTICE_RELATIONS,
  createSystem: createMeLawsRa8495PracticeSystem
});

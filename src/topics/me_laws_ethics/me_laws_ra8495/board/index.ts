import { MELAWSRA8495BOARD_VARS_DB } from "./schema.js";
import { MELAWSRA8495BOARD_RELATIONS } from "./relations.js";
import { createMeLawsRa8495BoardSystem } from "./system.js";
export const me_laws_ra8495_boardTopic = Object.freeze({
  id: "me_laws_ra8495_board",
  title: "RA 8495 Board of Mechanical Engineering",
  subject: "ME Laws",
  category: null,
  categoryPath: Object.freeze([]),
  varsDb: MELAWSRA8495BOARD_VARS_DB,
  equations: MELAWSRA8495BOARD_RELATIONS,
  createSystem: createMeLawsRa8495BoardSystem
});

import { MELAWSRA8495EXAM_VARS_DB } from "./schema.js";
import { MELAWSRA8495EXAM_RELATIONS } from "./relations.js";
import { createMeLawsRa8495ExamSystem } from "./system.js";
export const me_laws_ra8495_examTopic = Object.freeze({
  id: "me_laws_ra8495_exam",
  title: "RA 8495 Board Exam Rules",
  subject: "ME Laws",
  category: null,
  categoryPath: Object.freeze([]),
  varsDb: MELAWSRA8495EXAM_VARS_DB,
  equations: MELAWSRA8495EXAM_RELATIONS,
  createSystem: createMeLawsRa8495ExamSystem
});

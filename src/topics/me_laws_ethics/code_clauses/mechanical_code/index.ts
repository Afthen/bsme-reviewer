import { CODECLAUSESMECHANICALCODE_VARS_DB } from "./schema.js";
import { CODECLAUSESMECHANICALCODE_RELATIONS } from "./relations.js";
import { createCodeClausesMechanicalCodeSystem } from "./system.js";
export const code_clauses_mechanical_codeTopic = Object.freeze({
  id: "code_clauses_mechanical_code",
  title: "Mechanical Code Clauses",
  subject: "ME Laws",
  category: null,
  categoryPath: Object.freeze([]),
  varsDb: CODECLAUSESMECHANICALCODE_VARS_DB,
  equations: CODECLAUSESMECHANICALCODE_RELATIONS,
  createSystem: createCodeClausesMechanicalCodeSystem
});

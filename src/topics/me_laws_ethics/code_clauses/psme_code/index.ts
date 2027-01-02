import { CODECLAUSESPSMECODE_VARS_DB } from "./schema.js";
import { CODECLAUSESPSMECODE_RELATIONS } from "./relations.js";
import { createCodeClausesPsmeCodeSystem } from "./system.js";
export const code_clauses_psme_codeTopic = Object.freeze({
  id: "code_clauses_psme_code",
  title: "PSME Code Clauses",
  subject: "ME Laws",
  category: null,
  categoryPath: Object.freeze([]),
  varsDb: CODECLAUSESPSMECODE_VARS_DB,
  equations: CODECLAUSESPSMECODE_RELATIONS,
  createSystem: createCodeClausesPsmeCodeSystem
});

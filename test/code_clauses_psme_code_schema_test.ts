import test from "node:test";
import assert from "node:assert/strict";
import { createCodeClausesPsmeCodeSystem } from "@topics/me_laws_ethics/code_clauses/psme_code/system.js";
test("psme code system returns sys", () => {
  const s: any = createCodeClausesPsmeCodeSystem({ sys: "SI" });
  assert.equal(s.sys, "SI");
});

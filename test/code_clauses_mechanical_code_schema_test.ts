import test from "node:test";
import assert from "node:assert/strict";
import { createCodeClausesMechanicalCodeSystem } from "@topics/me_laws_ethics/code_clauses/mechanical_code/system.js";
test("mechanical code system returns sys", () => {
  const s: any = createCodeClausesMechanicalCodeSystem({ sys: "SI" });
  assert.equal(s.sys, "SI");
});

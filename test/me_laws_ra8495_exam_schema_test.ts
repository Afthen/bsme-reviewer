import test from "node:test";
import assert from "node:assert/strict";
import { createMeLawsRa8495ExamSystem } from "@topics/me_laws_ethics/me_laws_ra8495/exam/system.js";
test("exam system returns sys", () => {
  const s: any = createMeLawsRa8495ExamSystem({ sys: "SI" });
  assert.equal(s.sys, "SI");
});

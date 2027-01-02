import test from "node:test";
import assert from "node:assert/strict";
import { createMeLawsRa8495PracticeSystem } from "@topics/me_laws_ethics/me_laws_ra8495/practice/system.js";
test("practice system returns sys", () => {
  const s: any = createMeLawsRa8495PracticeSystem({ sys: "SI" });
  assert.equal(s.sys, "SI");
});

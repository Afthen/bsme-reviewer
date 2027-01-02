import test from "node:test";
import assert from "node:assert/strict";
import { createEthicsCodeDutiesSystem } from "@topics/me_laws_ethics/ethics_code/duties/system.js";
test("duties system returns sys", () => {
  const s: any = createEthicsCodeDutiesSystem({ sys: "SI" });
  assert.equal(s.sys, "SI");
});

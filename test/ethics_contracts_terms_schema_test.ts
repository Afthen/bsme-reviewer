import test from "node:test";
import assert from "node:assert/strict";
import { createEthicsContractsTermsSystem } from "@topics/me_laws_ethics/ethics_contracts/terms/system.js";
test("contracts system returns sys", () => {
  const s: any = createEthicsContractsTermsSystem({ sys: "SI" });
  assert.equal(s.sys, "SI");
});

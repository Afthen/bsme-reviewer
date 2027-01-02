import test from "node:test";
import assert from "node:assert/strict";
import { createEconomicsDepreciationSystem } from "@topics/engineering_economics/economics/depreciation/system.js";

test("depreciation system computes expected value", () => {
  const s: any = createEconomicsDepreciationSystem({ sys: "SI" });
  assert.ok(Math.abs(s.d - 200000) < 50);
});

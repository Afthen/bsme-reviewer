import test from "node:test";
import assert from "node:assert/strict";
import { createEconomicsCapitalizedCostSystem } from "@topics/engineering_economics/economics/capitalized_cost/system.js";

test("capitalized_cost system computes expected value", () => {
  const s: any = createEconomicsCapitalizedCostSystem({ sys: "SI" });
  assert.ok(Math.abs(s.CC - 1000000) < 50);
});

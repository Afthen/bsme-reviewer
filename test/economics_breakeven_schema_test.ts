import test from "node:test";
import assert from "node:assert/strict";
import { createEconomicsBreakevenSystem } from "@topics/engineering_economics/economics/breakeven/system.js";

test("breakeven system computes expected value", () => {
  const s: any = createEconomicsBreakevenSystem({ sys: "SI" });
  assert.ok(Math.abs(s.Q - 40000) < 50);
});

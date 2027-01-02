import test from "node:test";
import assert from "node:assert/strict";
import { createEconomicsAlternativesSystem } from "@topics/engineering_economics/economics/alternatives/system.js";

test("alternatives system computes expected value", () => {
  const s: any = createEconomicsAlternativesSystem({ sys: "SI" });
  assert.ok(Math.abs(s.P_A - 175816) < 50);
});

import test from "node:test";
import assert from "node:assert/strict";
import { ECONOMICSDEFERREDANNUITY_VARS_DB } from "@topics/engineering_economics/economics/deferred_annuity/schema.js";
import { createEconomicsDeferredAnnuitySystem } from "@topics/engineering_economics/economics/deferred_annuity/system.js";

test("deferred annuity system computes P=31300", () => {
  const s = createEconomicsDeferredAnnuitySystem({ sys: "SI" });
  assert.ok(Math.abs((s as any).P - 31300) < 50);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";

function close(actual, expected, label) {
  const tolerance = Math.max(1, Math.abs(expected)) * 1e-6;
  assert.ok(Number.isFinite(actual), label + " must be finite");
  assert.ok(Math.abs(actual - expected) <= tolerance, label + ": expected " + expected + ", received " + actual);
}

test("gas_compressors_work solve items", async () => {
  const t = await loadTopic("gas_compressors_work");
  const s = t.createSystem({ sys: "SI" });
  close(s.w, 0.287 * 300 * Math.log(800 / 100), "isothermal work");
});

test("gas_compressors_polytropic solve items", async () => {
  const t = await loadTopic("gas_compressors_polytropic");
  const s = t.createSystem({ sys: "SI" });
  close(s.w, (1.3 / 0.3) * 0.287 * 300 * ((800 / 100) ** (0.3 / 1.3) - 1), "polytropic work");
});

test("gas_compressors_volumetric solve items", async () => {
  const t = await loadTopic("gas_compressors_volumetric");
  const s = t.createSystem({ sys: "SI" });
  close(s.eta_v, 1 + 0.05 - 0.05 * (400 / 100) ** (1 / 1.3), "volumetric efficiency");
});
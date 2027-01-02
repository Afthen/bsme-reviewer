import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";

function close(actual, expected, label) {
  const tolerance = Math.max(1, Math.abs(expected)) * 1e-6;
  assert.ok(Number.isFinite(actual), label + " must be finite");
  assert.ok(Math.abs(actual - expected) <= tolerance, label + ": expected " + expected + ", received " + actual);
}

test("fans_blowers_air_power solve items", async () => {
  const t = await loadTopic("fans_blowers_air_power");
  const s = t.createSystem({ sys: "SI" });
  close(s.P, 2.5 * 400 / 0.70, "air power");
});

test("fans_blowers_fan_laws solve items", async () => {
  const t = await loadTopic("fans_blowers_fan_laws");
  const s = t.createSystem({ sys: "SI" });
  close(s.Q2, s.Q1 * (s.N2 / s.N1), "Q ratio");
  close(s.H2, s.H1 * (s.N2 / s.N1) ** 2, "H ratio");
  close(s.P2, s.P1 * (s.N2 / s.N1) ** 3, "P ratio");
});
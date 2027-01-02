import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";

function close(actual, expected, label) {
  const tolerance = Math.max(1, Math.abs(expected)) * 1e-6;
  assert.ok(Number.isFinite(actual), label + " must be finite");
  assert.ok(Math.abs(actual - expected) <= tolerance,
    label + ": expected " + expected + ", received " + actual);
}

test("pumps_power solve items match formula", async () => {
  const topic = await loadTopic("pumps_power");
  const s = topic.createSystem({ sys: "SI" });
  // rho=1000, g=9.81, Q=0.05, H=20, eta=0.75
  close(s.P_w, 1000 * 9.81 * 0.05 * 20, "water power");
  close(s.P_b, (1000 * 9.81 * 0.05 * 20) / 0.75, "brake power");
});

test("pumps_affinity_laws solve items match formula", async () => {
  const topic = await loadTopic("pumps_affinity_laws");
  const s = topic.createSystem({ sys: "SI" });
  // speed rises 20%: Q x1.20, H x1.44, P x1.73
  close(s.Q2, s.Q1 * 1.20, "Q ratio");
  close(s.H2, s.H1 * 1.44, "H ratio");
  close(s.P2, s.P1 * 1.728, "P ratio");
});

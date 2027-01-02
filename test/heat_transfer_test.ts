import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";

function close(actual, expected, label) {
  const tolerance = Math.max(1, Math.abs(expected)) * 1e-6;
  assert.ok(Number.isFinite(actual), label + " must be finite");
  assert.ok(Math.abs(actual - expected) <= tolerance, label + ": expected " + expected + ", received " + actual);
}

test("heat_transfer_conduction solve items", async () => {
  const t = await loadTopic("heat_transfer_conduction");
  const s = t.createSystem({ sys: "SI" });
  close(s.Q, 45 * 0.50 * 60 / 0.020, "conduction");
});

test("heat_transfer_convection_radiation solve items", async () => {
  const t = await loadTopic("heat_transfer_convection_radiation");
  const s = t.createSystem({ sys: "SI" });
  close(s.Qconv, 25 * 3.0 * 40, "convection");
  close(s.Qrad, 0.80 * 5.67e-8 * 3.0 * (500 ** 4 - 300 ** 4), "radiation");
});

test("heat_transfer_exchangers solve items", async () => {
  const t = await loadTopic("heat_transfer_exchangers");
  const s = t.createSystem({ sys: "SI" });
  close(s.LMTD, (45 - 35) / Math.log(45 / 35), "LMTD");
  close(s.Q, 500 * 4.0 * ((45 - 35) / Math.log(45 / 35)), "heat rate");
});
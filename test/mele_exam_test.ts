import test from "node:test";
import assert from "node:assert/strict";
import { buildMeleExam } from "@core/mastery/mele_exam.js";

const bank = {
  "prc-mathematics-economics-basic-sciences": [
    { id: "m1", subject: "prc-mathematics-economics-basic-sciences" as const, prompt: "m", choices: ["a", "b"], correctIndex: 0 },
    { id: "m2", subject: "prc-mathematics-economics-basic-sciences" as const, prompt: "m", choices: ["a", "b"], correctIndex: 0 }
  ],
  "prc-machine-design-materials-shop-practice": [
    { id: "d1", subject: "prc-machine-design-materials-shop-practice" as const, prompt: "d", choices: ["a", "b"], correctIndex: 0 }
  ],
  "prc-power-plant-engineering": [
    { id: "p1", subject: "prc-power-plant-engineering" as const, prompt: "p", choices: ["a", "b"], correctIndex: 0 },
    { id: "p2", subject: "prc-power-plant-engineering" as const, prompt: "p", choices: ["a", "b"], correctIndex: 0 }
  ]
};

test("builder is deterministic for the same seed", () => {
  const first = buildMeleExam(bank, { totalItems: 3, seed: "seed-a" });
  const second = buildMeleExam(bank, { totalItems: 3, seed: "seed-a" });
  assert.deepEqual(first.items.map(item => item.id), second.items.map(item => item.id));
});

test("builder uses no duplicate items", () => {
  const form = buildMeleExam(bank, { totalItems: 4, seed: "seed-b" });
  const ids = form.items.map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("builder respects weighted counts", () => {
  const form = buildMeleExam(bank, { totalItems: 4, seed: "seed-c" });
  assert.equal(form.items.length, 4);
});
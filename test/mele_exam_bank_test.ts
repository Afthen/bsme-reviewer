import test from "node:test";
import assert from "node:assert/strict";
import { MCQ_MANIFEST } from "@mcq/index.js";
import { MELE_MCQ_SUBJECT_TAGS } from "@mcq/mele_mcq_subject_tags.js";

test("every exam-eligible MCQ set is tagged to a blueprint subject", () => {
  const eligible = MCQ_MANIFEST.filter(set => set.subject !== "Civil Service Exam");
  for (const set of eligible) {
    assert.ok(MELE_MCQ_SUBJECT_TAGS[set.id], `${set.id} is not tagged`);
  }
});

test("math, power plant, and machine design have tagged sets", () => {
  const counts = new Map<string, number>();
  for (const set of MCQ_MANIFEST) {
    const tag = MELE_MCQ_SUBJECT_TAGS[set.id];
    if (!tag) continue;
    counts.set(tag.subject, (counts.get(tag.subject) ?? 0) + set.count);
  }
  assert.ok((counts.get("prc-mathematics-economics-basic-sciences") ?? 0) > 0);
  assert.ok((counts.get("prc-power-plant-engineering") ?? 0) > 0);
  assert.ok((counts.get("prc-machine-design-materials-shop-practice") ?? 0) >= 85);
});

test("machine design bank reaches blueprint weight", async () => {
  const { loadMcqSet } = await import("@mcq/index.js");
  const set = await loadMcqSet("mcq_machine_design_basics_01");
  assert.ok(set);
  assert.equal(set.questions?.length, 90, "machine design bank must hold ~90 items");
  const ids = new Set((set.questions ?? []).map(q => String(q.id)));
  assert.equal(ids.size, set.questions?.length, "machine design question ids must be unique");
  for (const question of set.questions ?? []) {
    assert.ok(Array.isArray(question.options) && question.options.length >= 2, `invalid options for ${question.id}`);
    assert.ok((question.options ?? []).includes(question.answer), `bad answer key for ${question.id}`);
    assert.ok(typeof question.q === "string" && question.q.trim(), `missing prompt for ${question.id}`);
    assert.ok(typeof question.explanation === "string" && question.explanation.trim(), `missing explanation for ${question.id}`);
  }
  assert.ok(MELE_MCQ_SUBJECT_TAGS["mcq_machine_design_basics_01"]);
});
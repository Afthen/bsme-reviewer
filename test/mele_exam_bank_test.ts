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

test("math and power plant have tagged sets; machine design is a documented gap", () => {
  const counts = new Map<string, number>();
  for (const set of MCQ_MANIFEST) {
    const tag = MELE_MCQ_SUBJECT_TAGS[set.id];
    if (!tag) continue;
    counts.set(tag.subject, (counts.get(tag.subject) ?? 0) + set.count);
  }
  assert.ok((counts.get("prc-mathematics-economics-basic-sciences") ?? 0) > 0);
  assert.ok((counts.get("prc-power-plant-engineering") ?? 0) > 0);
  assert.ok((counts.get("prc-machine-design-materials-shop-practice") ?? 0) > 0);
});

test("machine design set is tagged and has consistent answer keys", async () => {
  const { loadMcqSet } = await import("@mcq/index.js");
  const set = await loadMcqSet("mcq_machine_design_basics_01");
  assert.ok(set);
  for (const question of set.questions ?? []) {
    assert.ok((question.options ?? []).includes(question.answer), `bad answer key for ${question.id}`);
  }
  assert.ok(MELE_MCQ_SUBJECT_TAGS["mcq_machine_design_basics_01"]);
});
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MCQ_MANIFEST } from "@mcq/index.js";
import { MELE_MCQ_SUBJECT_TAGS } from "@mcq/mele_mcq_subject_tags.js";
import {
  MACHINE_DESIGN_BANK_ID,
  MACHINE_DESIGN_BLUEPRINT_SUBTOPICS,
  MACHINE_DESIGN_BLUEPRINT_WEIGHT
} from "@mcq/machine_design_blueprint.js";
import { renderMcqBank } from "@scripts/dev/generate_mcq_bank.js";

test("every exam-eligible MCQ set is tagged to a blueprint subject", () => {
  const eligible = MCQ_MANIFEST.filter(set => set.subject !== "Civil Service Exam");
  for (const entry of eligible) {
    assert.ok(MELE_MCQ_SUBJECT_TAGS[entry.id], `${entry.id} must be tagged to a MELE subject`);
  }
});

test("machine design bank reaches blueprint weight", async () => {
  const { loadMcqSet } = await import("@mcq/index.js");
  const set = await loadMcqSet(MACHINE_DESIGN_BANK_ID);
  assert.ok(set);
  assert.equal(set.questions?.length, MACHINE_DESIGN_BLUEPRINT_WEIGHT,
    "machine design bank must hold exactly its blueprint weight");
  const ids = new Set((set.questions ?? []).map(q => String(q.id)));
  assert.equal(ids.size, set.questions?.length, "machine design question ids must be unique");
  for (const question of set.questions ?? []) {
    assert.ok((question.options?.length ?? 0) >= 2, `too few options for ${question.id}`);
    assert.ok(question.options?.includes(String(question.answer)), `answer missing from options for ${question.id}`);
    assert.ok(typeof question.explanation === "string" && question.explanation.trim(), `missing explanation for ${question.id}`);
  }
  assert.ok(MELE_MCQ_SUBJECT_TAGS[MACHINE_DESIGN_BANK_ID]);
});

test("machine design bank covers each scoped blueprint subtopic share", async () => {
  const { loadMcqSet } = await import("@mcq/index.js");
  const set = await loadMcqSet(MACHINE_DESIGN_BANK_ID);
  assert.ok(set);
  assert.equal(MACHINE_DESIGN_BLUEPRINT_SUBTOPICS.length, 30, "machine design blueprint must hold 30 subtopics");
  const expected = new Map(MACHINE_DESIGN_BLUEPRINT_SUBTOPICS.map(row => [row.id, row.itemCount]));
  const counts = new Map<string, number>();
  for (const question of set.questions ?? []) {
    const subtopicId = question.blueprintSubtopicId;
    assert.ok(typeof subtopicId === "string" && subtopicId.length > 0,
      `question ${question.id} is missing its blueprintSubtopicId tag`);
    assert.ok(expected.has(subtopicId), `question ${question.id} is tagged to unknown subtopic ${subtopicId}`);
    counts.set(subtopicId, (counts.get(subtopicId) ?? 0) + 1);
  }
  for (const row of MACHINE_DESIGN_BLUEPRINT_SUBTOPICS) {
    const count = counts.get(row.id) ?? 0;
    assert.equal(count, row.itemCount,
      `subtopic ${row.id} has ${count} items, must equal blueprint share ${row.itemCount}`);
  }
});

test("machine design bank is generated from its per-subtopic template", () => {
  const template: unknown = JSON.parse(readFileSync(
    new URL("../scripts/mcq_bank_templates/machine_design_basics.json", import.meta.url),
    "utf8"
  ));
  const committed = readFileSync(
    new URL("../src/mcq/machine_design/basics/set.json", import.meta.url),
    "utf8"
  );
  assert.equal(renderMcqBank(template), committed,
    "machine design set.json must match its per-subtopic template");
});

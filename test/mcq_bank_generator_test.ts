import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MCQ_MANIFEST } from "@mcq/index.js";
import { MELE_MCQ_SUBJECT_TAGS } from "@mcq/mele_mcq_subject_tags.js";
import { renderMcqBank, renderMcqBlueprint } from "@scripts/dev/generate_mcq_bank.js";

test("generator is deterministic for the sample template", () => {
  const template = JSON.parse(readFileSync(new URL("./fixtures/mcq_bank_sample_template.json", import.meta.url), "utf8"));
  assert.equal(renderMcqBank(template), renderMcqBank(template));
  assert.equal(renderMcqBlueprint(template), renderMcqBlueprint(template));
});

test("golden file matches generated output for the sample template", () => {
  const template = JSON.parse(readFileSync(new URL("./fixtures/mcq_bank_sample_template.json", import.meta.url), "utf8"));
  const committed = readFileSync(new URL("./fixtures/mcq_bank_sample_set.json", import.meta.url), "utf8");
  assert.equal(renderMcqBank(template), committed);
});

test("every new bank subtopic meets its declared count", () => {
  for (const file of [
    "../scripts/mcq_bank_templates/industrial_plant_engineering.json",
    "../scripts/mcq_bank_templates/bosh_basic_occupational_safety_health.json"
  ]) {
    const template: any = JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));
    for (const subtopic of template.subtopics) {
      assert.ok(subtopic.questions.length >= 10, `${subtopic.blueprintSubtopicId} must have at least 10 items`);
    }
  }
});

test("new bank ids and tags are present and unique", () => {
  const newIds = ["mcq_industrial_plant_engineering", "mcq_basic_occupational_safety_health"];
  for (const id of newIds) {
    assert.ok(MCQ_MANIFEST.some(entry => entry.id === id), `${id} must be in MCQ_MANIFEST`);
    assert.ok(MELE_MCQ_SUBJECT_TAGS[id], `${id} must be tagged`);
  }
  const manifestIds = MCQ_MANIFEST.map(entry => entry.id);
  assert.equal(new Set(manifestIds).size, manifestIds.length, "MCQ_MANIFEST ids must be unique");
  const tagIds = Object.keys(MELE_MCQ_SUBJECT_TAGS);
  assert.equal(new Set(tagIds).size, tagIds.length, "subject tag ids must be unique");
});


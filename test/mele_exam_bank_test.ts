import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MCQ_MANIFEST } from "@mcq/index.js";
import { MELE_MCQ_SUBJECT_TAGS } from "@mcq/mele_mcq_subject_tags.js";
import { renderMcqBank } from "@scripts/dev/generate_mcq_bank.js";

interface BlueprintSubtopicRow {
  readonly id: string;
  readonly itemCount: number;
  readonly parentSectionId: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function machineDesignBlueprintRows(): BlueprintSubtopicRow[] {
  const raw: unknown = JSON.parse(readFileSync(
    new URL("../src/curriculum/catalog.json", import.meta.url),
    "utf8"
  ));
  if (!isRecord(raw) || !isRecord(raw.licensure) || !Array.isArray(raw.licensure.examinationGroups)) {
    throw new TypeError("Catalog is missing licensure.examinationGroups.");
  }
  const group = raw.licensure.examinationGroups.find(entry =>
    isRecord(entry) && entry.id === "prc-machine-design-materials-shop-practice"
  );
  if (!isRecord(group) || !isRecord(group.tosSourceTotals) || !Array.isArray(group.tosSourceTotals.sourceTopicRows)) {
    throw new TypeError("Machine design group is missing TOS topic rows.");
  }
  return group.tosSourceTotals.sourceTopicRows.map(row => {
    if (!isRecord(row) || typeof row.id !== "string" || typeof row.itemCount !== "number" ||
        !Number.isInteger(row.itemCount) || typeof row.parentSectionId !== "string") {
      throw new TypeError("Invalid machine design blueprint subtopic row.");
    }
    return { id: row.id, itemCount: row.itemCount, parentSectionId: row.parentSectionId };
  });
}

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
  assert.ok((set.questions?.length ?? 0) >= 90, "machine design bank must reach blueprint weight");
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

test("machine design bank covers each scoped blueprint subtopic share", async () => {
  const { loadMcqSet } = await import("@mcq/index.js");
  const set = await loadMcqSet("mcq_machine_design_basics_01");
  assert.ok(set);
  const scopedRows = machineDesignBlueprintRows()
    .filter(row => row.parentSectionId === "kinematics" || row.parentSectionId === "machine-design");
  assert.equal(scopedRows.length, 30, "machine design scoped blueprint must hold 30 subtopics");
  const scopedIds = new Set(scopedRows.map(row => row.id));
  const counts = new Map<string, number>();
  for (const question of set.questions ?? []) {
    const subtopicId = question.blueprintSubtopicId;
    assert.ok(typeof subtopicId === "string" && subtopicId.length > 0,
      `question ${question.id} is missing its blueprintSubtopicId tag`);
    assert.ok(scopedIds.has(subtopicId), `question ${question.id} is tagged to unknown subtopic ${subtopicId}`);
    counts.set(subtopicId, (counts.get(subtopicId) ?? 0) + 1);
  }
  for (const row of scopedRows) {
    const count = counts.get(row.id) ?? 0;
    assert.ok(count >= row.itemCount,
      `subtopic ${row.id} has ${count} items, below blueprint share ${row.itemCount}`);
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

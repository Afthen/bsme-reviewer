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
import {
  ME_INTEGRATIVE_BANK_ID,
  ME_INTEGRATIVE_BLUEPRINT_SUBTOPICS,
  ME_INTEGRATIVE_BLUEPRINT_WEIGHT
} from "@mcq/me_integrative_blueprint.js";
import {
  ME_LAWS_BANK_ID,
  ME_LAWS_BLUEPRINT_SUBTOPICS,
  ME_LAWS_BLUEPRINT_WEIGHT
} from "@mcq/me_laws_blueprint.js";
import {
  MANUFACTURING_BANK_ID,
  MANUFACTURING_BLUEPRINT_SUBTOPICS,
  MANUFACTURING_BLUEPRINT_WEIGHT
} from "@mcq/manufacturing_blueprint.js";
import {
  POWER_PLANT_BANK_ID,
  POWER_PLANT_BLUEPRINT_SUBTOPICS,
  POWER_PLANT_BLUEPRINT_WEIGHT
} from "@mcq/power_plant_blueprint.js";
import {
  PIPE_CNS_BANK_ID,
  PIPE_CNS_BLUEPRINT_SUBTOPICS,
  PIPE_CNS_BLUEPRINT_WEIGHT
} from "@mcq/pipe_cns_blueprint.js";
import { renderMcqBank } from "@scripts/dev/generate_mcq_bank.js";

interface ScopedBank {
  readonly label: string;
  readonly bankId: string;
  readonly subtopics: readonly { readonly id: string; readonly itemCount: number }[];
  readonly expectedSubtopicCount: number;
  readonly blueprintWeight: number;
  readonly templatePath: string;
  readonly setPath: string;
}

const SCOPED_BANKS: readonly ScopedBank[] = [
  {
    label: "machine design",
    bankId: MACHINE_DESIGN_BANK_ID,
    subtopics: MACHINE_DESIGN_BLUEPRINT_SUBTOPICS,
    expectedSubtopicCount: 30,
    blueprintWeight: MACHINE_DESIGN_BLUEPRINT_WEIGHT,
    templatePath: "../scripts/mcq_bank_templates/machine_design_basics.json",
    setPath: "../src/mcq/machine_design/basics/set.json"
  },
  {
    label: "ME integrative",
    bankId: ME_INTEGRATIVE_BANK_ID,
    subtopics: ME_INTEGRATIVE_BLUEPRINT_SUBTOPICS,
    expectedSubtopicCount: 8,
    blueprintWeight: ME_INTEGRATIVE_BLUEPRINT_WEIGHT,
    templatePath: "../scripts/mcq_bank_templates/me_integrative_basics.json",
    setPath: "../src/mcq/me_integrative/basics/set.json"
  },
  {
    label: "ME laws",
    bankId: ME_LAWS_BANK_ID,
    subtopics: ME_LAWS_BLUEPRINT_SUBTOPICS,
    expectedSubtopicCount: 4,
    blueprintWeight: ME_LAWS_BLUEPRINT_WEIGHT,
    templatePath: "../scripts/mcq_bank_templates/me_laws_ethics_codes_standards.json",
    setPath: "../src/mcq/me_laws/ethics_codes_standards/set.json"
  },
  {
    label: "manufacturing",
    bankId: MANUFACTURING_BANK_ID,
    subtopics: MANUFACTURING_BLUEPRINT_SUBTOPICS,
    expectedSubtopicCount: 7,
    blueprintWeight: MANUFACTURING_BLUEPRINT_WEIGHT,
    templatePath: "../scripts/mcq_bank_templates/manufacturing_machining_parameters.json",
    setPath: "../src/mcq/manufacturing/machining_parameters/set.json"
  },
  {
    label: "power plant",
    bankId: POWER_PLANT_BANK_ID,
    subtopics: POWER_PLANT_BLUEPRINT_SUBTOPICS,
    expectedSubtopicCount: 15,
    blueprintWeight: POWER_PLANT_BLUEPRINT_WEIGHT,
    templatePath: "../scripts/mcq_bank_templates/power_plant_basics.json",
    setPath: "../src/mcq/power_plant/basics/set.json"
  },
  {
    label: "pipe CNS",
    bankId: PIPE_CNS_BANK_ID,
    subtopics: PIPE_CNS_BLUEPRINT_SUBTOPICS,
    expectedSubtopicCount: 31,
    blueprintWeight: PIPE_CNS_BLUEPRINT_WEIGHT,
    templatePath: "../scripts/mcq_bank_templates/pipe_cns_blueprint.json",
    setPath: "../src/mcq/pipe_cns/blueprint/set.json"
  }
];

test("every exam-eligible MCQ set is tagged to a blueprint subject", () => {
  const eligible = MCQ_MANIFEST.filter(set => set.subject !== "Civil Service Exam");
  for (const entry of eligible) {
    assert.ok(MELE_MCQ_SUBJECT_TAGS[entry.id], `${entry.id} must be tagged to a MELE subject`);
  }
});

for (const bank of SCOPED_BANKS) {
  test(`${bank.label} bank reaches blueprint weight`, async () => {
    const { loadMcqSet } = await import("@mcq/index.js");
    const set = await loadMcqSet(bank.bankId);
    assert.ok(set);
    assert.ok(bank.blueprintWeight >= 25, bank.label + " bank must reach at least 25 items");
    assert.equal(set.questions?.length, bank.blueprintWeight,
      `${bank.label} bank must hold exactly its blueprint weight`);
    const ids = new Set((set.questions ?? []).map(q => String(q.id)));
    assert.equal(ids.size, set.questions?.length, `${bank.label} question ids must be unique`);
    for (const question of set.questions ?? []) {
      assert.ok((question.options?.length ?? 0) >= 2, `too few options for ${question.id}`);
      assert.ok(question.options?.includes(String(question.answer)), `answer missing from options for ${question.id}`);
      assert.ok(typeof question.explanation === "string" && question.explanation.trim(), `missing explanation for ${question.id}`);
    }
    assert.ok(MELE_MCQ_SUBJECT_TAGS[bank.bankId]);
  });

  test(`${bank.label} bank covers each scoped blueprint subtopic share`, async () => {
    const { loadMcqSet } = await import("@mcq/index.js");
    const set = await loadMcqSet(bank.bankId);
    assert.ok(set);
    assert.equal(bank.subtopics.length, bank.expectedSubtopicCount,
      `${bank.label} blueprint must hold ${bank.expectedSubtopicCount} subtopics`);
    const expected = new Map(bank.subtopics.map(row => [row.id, row.itemCount]));
    const counts = new Map<string, number>();
    for (const question of set.questions ?? []) {
      const subtopicId = question.blueprintSubtopicId;
      assert.ok(typeof subtopicId === "string" && subtopicId.length > 0,
        `question ${question.id} is missing its blueprintSubtopicId tag`);
      assert.ok(expected.has(subtopicId), `question ${question.id} is tagged to unknown subtopic ${subtopicId}`);
      counts.set(subtopicId, (counts.get(subtopicId) ?? 0) + 1);
    }
    for (const row of bank.subtopics) {
      const count = counts.get(row.id) ?? 0;
      assert.equal(count, row.itemCount,
        `subtopic ${row.id} has ${count} items, must equal blueprint share ${row.itemCount}`);
    }
  });

  test(`${bank.label} bank is generated from its per-subtopic template`, () => {
    const template: unknown = JSON.parse(readFileSync(new URL(bank.templatePath, import.meta.url), "utf8"));
    const committed = readFileSync(new URL(bank.setPath, import.meta.url), "utf8");
    assert.equal(renderMcqBank(template), committed,
      `${bank.label} set.json must match its per-subtopic template`);
  });
}

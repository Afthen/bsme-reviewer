import test from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST } from "@topics/index.js";
import { MELE_TOPIC_SUBJECTS } from "@curriculum/mesl/mele_topic_subject_map.js";

const SUBJECTS = new Set([
  "prc-mathematics-economics-basic-sciences",
  "prc-machine-design-materials-shop-practice",
  "prc-power-plant-engineering"
]);

test("every topic maps to a MELE blueprint subject", () => {
  for (const topic of TOPIC_MANIFEST) {
    assert.ok(MELE_TOPIC_SUBJECTS[topic.id], `${topic.id} is unmapped`);
    assert.ok(SUBJECTS.has(MELE_TOPIC_SUBJECTS[topic.id]), `${topic.id} has an invalid subject`);
  }
});

test("every blueprint subject has at least one topic", () => {
  const used = new Set(Object.values(MELE_TOPIC_SUBJECTS));
  for (const subject of SUBJECTS) assert.ok(used.has(subject), `${subject} has no topics`);
});
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { loadTopic } from "../src/topics/index.js";
import { validateTopic } from "./validator.js";

const ROOT = process.cwd();
const tos = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/prc-mele-tos-structure.json"), "utf8"));
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "src/curriculum/catalog.json"), "utf8"));

const expected = [
  ["springs_cantilever_leaf", "2.0", "2.11"],
  ["springs_helical_coil", "2.0", "2.11"],
  ["spur_gears", "2.0", "2.15"],
  ["helical_gears", "2.0", "2.16"],
  ["bevel_gears", "2.0", "2.17"],
  ["keys_shaft_keys", "2.0", "2.13"],
  ["pv_thin_walled_cylinders", "2.0", "2.21"],
  ["shafting_rigidity_torsion", "2.0", "2.12"]
];

test("Machine Design topics map directly to their exact official PRC TOS subtopics", async () => {
  const mappings = tos.directTopicRowMappings.filter(row =>
    row.groupId === "prc-machine-design-materials-shop-practice" && row.competencyId === "machine-design"
  );
  assert.deepEqual(mappings.map(row => [row.contentId, row.tosGroupId, row.tosRowId]), expected);
  for (const [contentId, tosGroupId, tosRowId] of expected) {
    const mapping = mappings.find(row => row.contentId === contentId);
    assert.equal(mapping.mappingStatus, "reviewed-direct-subtopic-link");
    assert.equal(mapping.courseMediated, false);
    const catalogRow = catalog.contentCrosswalk.generatedProblemTopics.find(row => row.contentId === contentId);
    assert.ok(catalogRow);
    const catalogRef = catalogRow.competencyRefs.find(ref =>
      ref.prcGroupId === "prc-machine-design-materials-shop-practice" &&
      ref.competencyId === "machine-design"
    );
    assert.ok(catalogRef);
    assert.deepEqual(
      [catalogRef.tosGroupId, catalogRef.tosRowId, catalogRef.mappingStatus],
      [tosGroupId, tosRowId, "reviewed-direct-subtopic-link"]
    );
    assert.ok(catalogRef.rationale.length > 40);
    assert.ok(catalogRef.evidencePaths.length >= 2);
    const section = tos.sections.find(row => row.id === "machine-design");
    const group = section.officialTosRows.find(row => row.id === tosGroupId);
    assert.ok(group);
    assert.ok(group.subtopics.some(row => row.id === tosRowId));
    const topic = await loadTopic(contentId);
    assert.ok(topic, contentId + " must be registered");
    assert.equal(topic.id, contentId);
    assert.ok(topic.equations.length > 0);
    assert.deepEqual(validateTopic(topic).errors, []);
  }
});

test("Machine Design direct links remain narrower than the competency and do not imply assessment or learner mastery", () => {
  const row = tos.competencyKnowledgeAssessmentMatrix.find(item =>
    item.groupId === "prc-machine-design-materials-shop-practice" && item.competencyId === "machine-design"
  );
  assert.equal(row.knowledgeStatus, "reviewed-direct-topic-to-tos-subtopic-link");
  assert.deepEqual(row.directTopicToTosSubtopicLinks.map(item => item.contentId), expected.map(item => item[0]));
  assert.equal(row.assessmentStatus, "generated-problem-topic-candidate-no-direct-mcq-link");
  assert.equal(row.learnerEvidenceStatus, "not-traced");
  assert.equal(row.coverageStatus, "not-validated");
  assert.deepEqual(row.directMcqBankIds, []);
  const assessment = tos.representativeAssessmentCoverage.find(item =>
    item.groupId === "prc-machine-design-materials-shop-practice" && item.competencyId === "machine-design"
  );
  assert.deepEqual(assessment.generatedProblemTopicIds, expected.map(item => item[0]));
  assert.deepEqual(assessment.directMcqBankIds, []);
  assert.equal(assessment.learnerEvidenceStatus, "not-traced");
});

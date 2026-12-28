import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { loadTopic } from "../src/topics/index.js";
import { validateTopic } from "./validator.js";

const ROOT = process.cwd();
const tos = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/prc-mele-tos-structure.json"), "utf8"));
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "src/curriculum/catalog.json"), "utf8"));
const mechanicalTestSource = fs.readFileSync(path.join(ROOT, "test/mechanical_topics_test.js"), "utf8");
const groupIds = ["prc-mathematics-economics-basic-sciences", "prc-machine-design-materials-shop-practice"];
const topicIds = [
  "stress_axial_members",
  "stress_beam_bending_shear",
  "stress_combined_loading",
  "stress_concentration",
  "stress_fatigue",
  "stress_shear_and_bearing",
  "stress_static_failure",
  "stress_thermal_stress",
  "stress_torsion",
  "stress_transformation_mohr"
];

test("Stress Analysis and Strength of Materials candidates resolve to active validated topic modules", async () => {
  const stress = tos.courseMediatedCandidateCrosswalk.find(row => row.groupId === "prc-machine-design-materials-shop-practice" && row.competencyId === "stress-analysis");
  const strength = tos.courseMediatedCandidateCrosswalk.find(row => row.groupId === "prc-mathematics-economics-basic-sciences" && row.competencyId === "strength-of-materials");
  assert.deepEqual(stress.candidateContentIds, topicIds);
  assert.deepEqual(strength.candidateContentIds, topicIds);
  for (const id of topicIds) {
    const crosswalkRow = catalog.contentCrosswalk.generatedProblemTopics.find(row => row.contentId === id);
    assert.ok(crosswalkRow, `missing generated topic crosswalk row: ${id}`);
    assert.deepEqual([...crosswalkRow.prcGroupIds].sort(), [...groupIds].sort());
    assert.ok(mechanicalTestSource.includes(`loadTopic("${id}")`), `mechanical regression suite must load ${id}`);
    const topic = await loadTopic(id);
    assert.ok(topic, `topic registry must load ${id}`);
    assert.equal(topic.id, id);
    assert.ok(topic.equations.length > 0, `${id} must expose relations`);
    const report = validateTopic(topic);
    assert.deepEqual(report.errors, [], `${id} validation errors`);
    for (const sys of ["SI", "US"]) {
      const state = topic.createSystem({ sys });
      for (const [key, meta] of Object.entries(topic.varsDb)) {
        if (meta.isAbstract) continue;
        assert.ok(Number.isFinite(state[key]), `${id}[${sys}].${key} must be numeric`);
        assert.ok(state._u[key], `${id}[${sys}]._u.${key} must declare units`);
      }
    }
  }
  assert.equal(stress.validationStatus, "not-validated");
  assert.equal(strength.validationStatus, "not-validated");
  assert.equal(stress.status, "course-mediated-candidate-ambiguous");
  assert.equal(strength.status, "course-mediated-candidate-ambiguous");
  assert.ok(tos.courseMappingAudit.ambiguousRows.some(row => row.courseId === "mechanics-deformable-bodies"));
});

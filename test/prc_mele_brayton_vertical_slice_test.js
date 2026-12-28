import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { loadTopic } from "../src/topics/index.js";
import { convertUnitValue, DIMENSIONS } from "../src/cas/units/index.js";
import { validateTopic } from "./validator.js";

const ROOT = process.cwd();
const tos = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/prc-mele-tos-structure.json"), "utf8"));
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "src/curriculum/catalog.json"), "utf8"));
const close = (actual, expected, label, tolerance = 1e-9) => {
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${label}: expected ${expected}, got ${actual}`);
};

test("Ideal Brayton maps to Power Plant Design TOS subtopic 2.2 with an independent closed-form oracle", async () => {
  const powerPlantThermodynamics = tos.courseMediatedCandidateCrosswalk.find(row =>
    row.groupId === "prc-power-plant-engineering" && row.competencyId === "thermodynamics"
  );
  assert.ok(powerPlantThermodynamics.candidateContentIds.includes("powerplant_design_brayton_ideal"));
  assert.equal(powerPlantThermodynamics.validationStatus, "not-validated");
  assert.equal(powerPlantThermodynamics.status, "course-mediated-candidate-ambiguous");
  const mathematicsThermodynamics = tos.courseMediatedCandidateCrosswalk.find(row =>
    row.groupId === "prc-mathematics-economics-basic-sciences" && row.competencyId === "thermodynamics"
  );
  assert.ok(!mathematicsThermodynamics.candidateContentIds.includes("powerplant_design_brayton_ideal"));

  const rowCandidates = tos.representativeTopicRowCandidates.filter(row =>
    row.contentId === "powerplant_design_brayton_ideal"
  );
  assert.equal(rowCandidates.length, 1);
  assert.equal(rowCandidates[0].groupId, "prc-power-plant-engineering");
  assert.equal(rowCandidates[0].competencyId, "thermodynamics");
  assert.deepEqual(rowCandidates[0].candidateTosRows, [{ tosGroupId: "1.0", tosRowId: "1.3" }]);
  assert.equal(rowCandidates[0].mappingStatus, "candidate-not-validated");
  assert.equal(rowCandidates[0].courseMediated, true);

  const directMapping = tos.directTopicRowMappings.find(row =>
    row.contentId === "powerplant_design_brayton_ideal"
  );
  assert.ok(directMapping);
  assert.equal(directMapping.groupId, "prc-power-plant-engineering");
  assert.equal(directMapping.competencyId, "power-plant-design");
  assert.equal(directMapping.tosGroupId, "2.0");
  assert.equal(directMapping.tosRowId, "2.2");
  assert.equal(directMapping.tosTitle, "Gas Turbine Power Plant");
  assert.equal(directMapping.mappingStatus, "reviewed-direct-subtopic-link");
  assert.equal(directMapping.courseMediated, false);

  const assessment = tos.representativeAssessmentCoverage.find(row =>
    row.groupId === "prc-power-plant-engineering" && row.competencyId === "thermodynamics"
  );
  assert.deepEqual(assessment.directMcqBankIds, []);
  assert.equal(assessment.learnerEvidenceStatus, "not-traced");
  const designAssessment = tos.representativeAssessmentCoverage.find(row =>
    row.groupId === "prc-power-plant-engineering" && row.competencyId === "power-plant-design"
  );
  assert.deepEqual(designAssessment.generatedProblemTopicIds, ["powerplant_design_brayton_ideal"]);
  assert.deepEqual(designAssessment.directMcqBankIds, []);
  assert.equal(designAssessment.mappingStatus, "reviewed-direct-subtopic-link");
  assert.equal(designAssessment.learnerEvidenceStatus, "not-traced");
  const mcqBanks = catalog.contentCrosswalk.multipleChoiceBanks;
  for (const bankId of assessment.relatedMcqBankIds) {
    const bank = mcqBanks.find(row => row.contentId === bankId);
    assert.ok(bank, bankId);
    assert.ok(bank.prcGroupIds.includes("prc-power-plant-engineering"), bankId + " must be only a group-related candidate");
  }
  assert.deepEqual(mcqBanks.filter(bank =>
    bank.primaryCourseId === "thermodynamics-2" ||
    (bank.secondaryCourseIds || []).includes("thermodynamics-2")
  ), [], "no MCQ bank is directly crosswalked to the thermodynamics-2 course");

  const crosswalk = catalog.contentCrosswalk.generatedProblemTopics.find(row => row.contentId === "powerplant_design_brayton_ideal");
  assert.equal(crosswalk.primaryCourseId, "power-plant-design-renewable-energy");
  assert.deepEqual(crosswalk.secondaryCourseIds, ["thermodynamics-2"]);
  assert.deepEqual(crosswalk.prcGroupIds, ["prc-power-plant-engineering"]);
  assert.deepEqual(crosswalk.competencyRefs.map(ref => ({
    prcGroupId: ref.prcGroupId, competencyId: ref.competencyId,
    tosGroupId: ref.tosGroupId, tosRowId: ref.tosRowId, mappingStatus: ref.mappingStatus
  })), [{
    prcGroupId: "prc-power-plant-engineering",
    competencyId: "power-plant-design",
    tosGroupId: "2.0",
    tosRowId: "2.2",
    mappingStatus: "reviewed-direct-subtopic-link"
  }]);
  const groupIds = ["prc-mathematics-economics-basic-sciences", "prc-power-plant-engineering"];
  const courseRows = catalog.curriculumToLicensure.filter(row => ["thermodynamics-1", "thermodynamics-2"].includes(row.courseId));
  assert.equal(courseRows.length, 2);
  for (const row of courseRows) {
    assert.deepEqual(row.prcGroupIds, groupIds);
    assert.deepEqual(row.competencyIds, ["thermodynamics"]);
  }

  const designCourseRow = catalog.curriculumToLicensure.find(row => row.courseId === "power-plant-design-renewable-energy");
  assert.ok(designCourseRow);
  assert.deepEqual(designCourseRow.prcGroupIds, ["prc-power-plant-engineering"]);
  assert.ok(designCourseRow.competencyIds.includes("power-plant-design"));

  const topic = await loadTopic("powerplant_design_brayton_ideal");
  assert.ok(topic);
  assert.equal(topic.id, "powerplant_design_brayton_ideal");
  assert.equal(typeof topic.createSpatialView, "function");
  assert.deepEqual(validateTopic(topic).errors, []);
  assert.ok(topic.equations.some(equation => equation.id === "eq_brayton_ideal_eta"));

  const si = topic.createSystem({ sys: "SI" });
  const us = topic.createSystem({ sys: "US" });
  const tau = Math.pow(si.r_p, (si.gamma - 1) / si.gamma);
  const expectedT2 = si.T_1 * tau;
  const expectedT4 = si.T_3 / tau;
  const expectedEfficiency = 1 - 1 / tau;
  const expectedHeatIn = si.c_p * (si.T_3 - expectedT2);
  const expectedNetWork = expectedEfficiency * expectedHeatIn;
  const expectedHeatOut = expectedHeatIn - expectedNetWork;
  const expectedNetPower = si.m_dot * expectedNetWork;
  close(si.T_2, expectedT2, "compressor exit temperature");
  close(si.T_4, expectedT4, "turbine exit temperature");
  close(si.eta_th, expectedEfficiency, "closed-form ideal Brayton efficiency");
  close(si.q_in, expectedHeatIn, "specific heat input");
  close(si.w_net, expectedNetWork, "net specific work");
  close(si.q_out, expectedHeatOut, "specific heat rejection");
  close(si.P_net, expectedNetPower, "net cycle power");
  close(us.eta_th, si.eta_th, "SI/US efficiency invariance");
  close(us.r_p, si.r_p, "SI/US pressure-ratio invariance");
  close(us.gamma, si.gamma, "SI/US specific-heat-ratio invariance");
  close(us.T_1, convertUnitValue(si.T_1, "K", "°R", DIMENSIONS.TEMPERATURE), "US inlet temperature");
  close(us.T_3, convertUnitValue(si.T_3, "K", "°R", DIMENSIONS.TEMPERATURE), "US turbine inlet temperature");
});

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

test("Ideal Brayton Thermodynamics candidate resolves to a valid topic with an independent closed-form oracle", async () => {
  const groupIds = ["prc-mathematics-economics-basic-sciences", "prc-power-plant-engineering"];
  for (const groupId of groupIds) {
    const candidate = tos.courseMediatedCandidateCrosswalk.find(row => row.groupId === groupId && row.competencyId === "thermodynamics");
    assert.ok(candidate.candidateContentIds.includes("powerplant_design_brayton_ideal"));
    assert.equal(candidate.validationStatus, "not-validated");
    assert.equal(candidate.status, "course-mediated-candidate-ambiguous");
  }

  const rowCandidates = tos.representativeTopicRowCandidates.filter(row =>
    row.contentId === "powerplant_design_brayton_ideal"
  );
  assert.equal(rowCandidates.length, 2);
  for (const row of rowCandidates) {
    assert.equal(row.mappingStatus, "candidate-not-validated");
    assert.equal(row.courseMediated, true);
  }
  const assessment = tos.representativeAssessmentCoverage.find(row =>
    row.groupId === "prc-power-plant-engineering" && row.competencyId === "thermodynamics"
  );
  assert.deepEqual(assessment.directMcqBankIds, []);
  assert.equal(assessment.learnerEvidenceStatus, "not-traced");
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
  assert.equal(crosswalk.primaryCourseId, "thermodynamics-2");
  assert.deepEqual(crosswalk.prcGroupIds, groupIds);
  const groupIds = ["prc-mathematics-economics-basic-sciences", "prc-power-plant-engineering"];
  const courseRows = catalog.curriculumToLicensure.filter(row => ["thermodynamics-1", "thermodynamics-2"].includes(row.courseId));
  assert.equal(courseRows.length, 2);
  for (const row of courseRows) {
    assert.deepEqual(row.prcGroupIds, groupIds);
    assert.deepEqual(row.competencyIds, ["thermodynamics"]);
  }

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

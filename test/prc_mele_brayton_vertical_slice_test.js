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

  // Keep this fixture independent of the returned system object. If the system's
  // declared inputs drift, the oracle must fail instead of adapting to them.
  const fixture = Object.freeze({
    P_1: 100,
    r_p: 8,
    T_1: 300,
    T_3: 1400,
    gamma: 1.4,
    c_p: 1.005,
    m_dot: 4
  });
  const tau = Math.pow(fixture.r_p, (fixture.gamma - 1) / fixture.gamma);
  const T_2 = fixture.T_1 * tau;
  const T_4 = fixture.T_3 / tau;
  const w_c = fixture.c_p * (T_2 - fixture.T_1);
  const w_t = fixture.c_p * (fixture.T_3 - T_4);
  const w_net = w_t - w_c;
  const q_in = fixture.c_p * (fixture.T_3 - T_2);
  const q_out = fixture.c_p * (T_4 - fixture.T_1);
  const eta_th = w_net / q_in;
  const eta_from_pressure_ratio = 1 - 1 / tau;
  const expected = {
    P_1: fixture.P_1,
    P_2: fixture.P_1 * fixture.r_p,
    P_3: fixture.P_1 * fixture.r_p,
    P_4: fixture.P_1,
    r_p: fixture.r_p,
    T_1: fixture.T_1,
    T_2,
    T_3: fixture.T_3,
    T_4,
    gamma: fixture.gamma,
    c_p: fixture.c_p,
    m_dot: fixture.m_dot,
    w_c,
    w_t,
    w_net,
    q_in,
    q_out,
    eta_th,
    P_net: fixture.m_dot * w_net
  };
  close(eta_th, eta_from_pressure_ratio, "independent efficiency identities");
  close(q_in, q_out + w_net, "independent first-law closure");

  const si = topic.createSystem({ sys: "SI" });
  const us = topic.createSystem({ sys: "US" });
  for (const [name, value] of Object.entries(expected)) {
    close(si[name], value, "SI " + name);
  }

  const expectedUs = {
    P_1: convertUnitValue(expected.P_1, "kPa", "psi", DIMENSIONS.PRESSURE),
    P_2: convertUnitValue(expected.P_2, "kPa", "psi", DIMENSIONS.PRESSURE),
    P_3: convertUnitValue(expected.P_3, "kPa", "psi", DIMENSIONS.PRESSURE),
    P_4: convertUnitValue(expected.P_4, "kPa", "psi", DIMENSIONS.PRESSURE),
    r_p: expected.r_p,
    T_1: convertUnitValue(expected.T_1, "K", "°R", DIMENSIONS.TEMPERATURE),
    T_2: convertUnitValue(expected.T_2, "K", "°R", DIMENSIONS.TEMPERATURE),
    T_3: convertUnitValue(expected.T_3, "K", "°R", DIMENSIONS.TEMPERATURE),
    T_4: convertUnitValue(expected.T_4, "K", "°R", DIMENSIONS.TEMPERATURE),
    gamma: expected.gamma,
    c_p: convertUnitValue(expected.c_p, "kJ/(kg*ΔK)", "Btu/(lb_m*Δ°R)", DIMENSIONS.SPECIFIC_HEAT_CAPACITY),
    m_dot: convertUnitValue(expected.m_dot, "kg/s", "lb_m/s", DIMENSIONS.MASS_FLOW),
    w_c: convertUnitValue(expected.w_c, "kJ/kg", "Btu/lb_m", DIMENSIONS.SPECIFIC_ENERGY),
    w_t: convertUnitValue(expected.w_t, "kJ/kg", "Btu/lb_m", DIMENSIONS.SPECIFIC_ENERGY),
    w_net: convertUnitValue(expected.w_net, "kJ/kg", "Btu/lb_m", DIMENSIONS.SPECIFIC_ENERGY),
    q_in: convertUnitValue(expected.q_in, "kJ/kg", "Btu/lb_m", DIMENSIONS.SPECIFIC_ENERGY),
    q_out: convertUnitValue(expected.q_out, "kJ/kg", "Btu/lb_m", DIMENSIONS.SPECIFIC_ENERGY),
    eta_th: expected.eta_th,
    P_net: convertUnitValue(expected.P_net, "kW", "Btu/s", DIMENSIONS.POWER)
  };
  for (const [name, value] of Object.entries(expectedUs)) {
    close(us[name], value, "US " + name);
  }
  close(si.w_net, si.w_t - si.w_c, "SI work balance");
  close(si.q_in, si.q_out + si.w_net, "SI first-law closure");
  close(si.P_net, si.m_dot * si.w_net, "SI power balance");
  close(us.w_net, us.w_t - us.w_c, "US work balance");
  close(us.q_in, us.q_out + us.w_net, "US first-law closure");
  close(us.P_net, us.m_dot * us.w_net, "US power balance");
});

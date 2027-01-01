import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TOPIC_MANIFEST } from "@topics/index.js";
import { loadCurriculumKnowledgeGraph } from "@curriculum/knowledge_graph.js";
import { MCQ_MANIFEST } from "@mcq/index.js";
import { MESL_STATICS_TOPICS } from "@curriculum/mesl/courses/statics.js";
import { MESL_DYNAMICS_TOPICS } from "@curriculum/mesl/courses/dynamics.js";
import { MESL_ALGEBRA_TOPICS } from "@curriculum/mesl/algebra.js";
import { MESL_TRIGONOMETRY_TOPICS } from "@curriculum/mesl/trigonometry.js";
import { MESL_GEOMETRY_TOPICS } from "@curriculum/mesl/geometry.js";
import { MESL_STATISTICS_TOPICS } from "@curriculum/mesl/statistics.js";
import { MESL_DIFFERENTIAL_CALCULUS_TOPICS } from "@curriculum/mesl/differential_calculus.js";
import { MESL_INTEGRAL_CALCULUS_TOPICS } from "@curriculum/mesl/integral_calculus.js";
import { MESL_DIFFERENTIAL_EQUATIONS_TOPICS } from "@curriculum/mesl/differential_equations.js";
import { MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS } from "@curriculum/mesl/courses/linear_algebra.js";
import { MESL_ADVANCED_ANALYSIS_TOPICS } from "@curriculum/mesl/courses/multivariable_calculus.js";
import { MESL_STRENGTH_TOPICS } from "@curriculum/mesl/courses/strength_of_materials.js";
import { MESL_ENGINEERING_ECONOMICS_TOPICS } from "@curriculum/mesl/courses/engineering_economics.js";


const catalog = JSON.parse(readFileSync(
  new URL("../src/curriculum/catalog.json", import.meta.url),
  "utf8"
));

function uniqueIds(items, label) {
  const ids = items.map(item => item.id);
  assert.equal(new Set(ids).size, ids.length, `${label} IDs must be unique`);
  return new Set(ids);
}

function assertAcyclic(courses) {
  const byId = new Map(courses.map(course => [course.id, course]));
  const visiting = new Set();
  const visited = new Set();
  function visit(id) {
    assert.ok(byId.has(id), `prerequisite references unknown course: ${id}`);
    if (visiting.has(id)) throw new Error(`prerequisite cycle includes ${id}`);
    if (visited.has(id)) return;
    visiting.add(id);
    for (const prerequisiteId of byId.get(id).prerequisiteIds ?? []) visit(prerequisiteId);
    visiting.delete(id);
    visited.add(id);
  }
  for (const course of courses) visit(course.id);
}

function assertExactCrosswalk(entries, manifest, label) {
  const ids = new Set(entries.map(item => item.contentId));
  assert.equal(ids.size, entries.length, `${label} crosswalk IDs must be unique`);
  const expected = new Set(manifest.map(item => item.id));
  assert.deepEqual([...ids].sort(), [...expected].sort(),
    `${label} crosswalk must classify every current registry entry exactly once`);
}

test("BSME curriculum catalog has unique IDs and valid source provenance", () => {
  assert.equal(catalog.schemaVersion, 1);
  const sourceIds = uniqueIds(catalog.sources, "source");
  const groupIds = uniqueIds(catalog.curriculum.groups, "curriculum group");
  const courseIds = uniqueIds(catalog.curriculum.courses, "curriculum course");
  const foundationIds = uniqueIds(catalog.curriculum.foundationalSupplement, "foundation");
  const prcGroupIds = uniqueIds(catalog.licensure.examinationGroups, "PRC examination group");
  const professionalPracticeIds = uniqueIds(catalog.licensure.professionalPracticeTopics, "professional-practice topic");
  const economicsTopicIds = uniqueIds(catalog.licensure.engineeringEconomicsTopics, "engineering-economics topic");

  assert.ok(sourceIds.has(catalog.curriculum.sourceId));
  assert.ok(sourceIds.has(catalog.licensure.sourceId));
  assert.ok(groupIds.has("mathematics"));
  assert.ok(courseIds.has("calculus-1"));
  assert.ok(foundationIds.has("algebra"));
  assert.ok(prcGroupIds.has("prc-mathematics-economics-basic-sciences"));
  assert.ok(professionalPracticeIds.has("philippine-mechanical-engineering-act"));
  assert.ok(professionalPracticeIds.has("obligations-and-contracts"));
  assert.ok(professionalPracticeIds.has("code-of-ethics-mechanical-engineers"));
  assert.ok(professionalPracticeIds.has("mechanical-engineering-code"));
  assert.ok(economicsTopicIds.has("interest-annuities-depreciation"));
  const mesl = catalog.curriculum.integrativeScopes.find(scope => scope.id === "mesl-bsme-integrative");
  assert.ok(mesl);
  assert.equal(mesl.provenance, "owner-supplied-subject-scope");
  const meslCurriculum = catalog.curriculum.meslCurriculum;
  assert.equal(meslCurriculum.schemaVersion, 1);
  assert.equal(meslCurriculum.provenance, "owner-supplied-subject-scope");
  assert.equal(meslCurriculum.foundations.length, 10);
  assert.equal(meslCurriculum.courses.length, 7);
  assert.equal(meslCurriculum.professionalPracticeTopics.length, 4);
  const studyReferenceIds = uniqueIds(meslCurriculum.studyReferences, "MESL study reference");
  const usedStudyReferenceIds = new Set();
  for (const reference of meslCurriculum.studyReferences) {
    assert.match(reference.url, /^https:\/\//, "study references must use HTTPS");
    assert.equal(reference.authorityStatus, "recommended-study-resource-not-official-requirement");
    assert.ok(reference.scope.length > 20, "study reference scope must be explicit");
  }
  for (const item of [...meslCurriculum.foundations, ...meslCurriculum.courses]) {
    for (const module of item.modules) {
      for (const referenceId of module.referenceIds ?? []) {
        assert.ok(studyReferenceIds.has(referenceId), `unknown MESL study reference ${referenceId}`);
        usedStudyReferenceIds.add(referenceId);
      }
    }
  }
  assert.deepEqual([...usedStudyReferenceIds].sort(), [...studyReferenceIds].sort(),
    "every MESL study reference must be mapped to an authored module");
  const geometryFoundation = meslCurriculum.foundations.find(item => item.id === "plane-solid-geometry");
  assert.equal(geometryFoundation.referenceCoverageStatus, "partial");
  assert.match(geometryFoundation.referenceCoverageNote, /solid-geometry reference remains unassigned/i);
  assert.deepEqual(mesl.foundationIds, meslCurriculum.foundations.map(item => item.id));
  assert.deepEqual(mesl.courseIds, meslCurriculum.courses.map(item => item.id));
  assert.deepEqual(mesl.professionalPracticeTopicIds, meslCurriculum.professionalPracticeTopics.map(item => item.id));
  for (const id of mesl.foundationIds) assert.ok(foundationIds.has(id), `unknown MESL foundation ${id}`);
  for (const course of meslCurriculum.courses) {
    assert.ok(course.relatedCatalogCourseIds.length > 0, `MESL course lacks a BSME mapping: ${course.id}`);
    for (const id of course.relatedCatalogCourseIds) assert.ok(courseIds.has(id), `unknown related BSME course ${id}`);
  }
  for (const topic of meslCurriculum.professionalPracticeTopics) {
    assert.ok(professionalPracticeIds.has(topic.id), `unknown MESL professional-practice topic ${topic.id}`);
    assert.ok(sourceIds.has(topic.sourceId), `unknown professional-practice source ${topic.sourceId}`);
  }
  for (const item of [...meslCurriculum.foundations, ...meslCurriculum.courses, ...meslCurriculum.professionalPracticeTopics]) {
    assert.ok(item.modules.length >= 2, `MESL item needs an authored outline: ${item.id}`);
    assert.equal(new Set(item.modules.map(module => module.id)).size, item.modules.length);
    for (const module of item.modules) {
      assert.ok(module.topics.length > 0);
      assert.ok(module.learningOutcomes.length > 0);
      assert.ok(module.assessmentPatterns.length > 0);
    }
  }
  assert.equal(
    catalog.licensure.examinationGroups[0].competencies
      .reduce((sum, competency) => sum + competency.weightPercentWithinGroup, 0),
    100,
    "PRC Mathematics/Economics/Basic Sciences competency weights must total 100%"
  );
  assert.ok(catalog.scope.nonClaims.length >= 3);
  assert.match(catalog.sources.find(source => source.id === "ched-cmo-97-2017").url, /legacy\.ched\.gov\.ph/);
  const creditSummary = catalog.curriculum.creditUnitSummary;
  assert.equal(creditSummary.totalMinimumUnits, 172);
  assert.equal(creditSummary.technicalUnits, 122);
  assert.equal(creditSummary.nontechnicalUnits, 50);
  assert.equal(
    catalog.curriculum.prerequisitePolicy.basis,
    "reviewer-recommended-learning-sequence"
  );
  const declaredUnits = new Map(creditSummary.groupUnits.map(group => [group.groupId, group.units]));
  for (const group of catalog.curriculum.groups) {
    const computed = catalog.curriculum.courses
      .filter(course => course.groupId === group.id)
      .reduce((sum, course) => sum + course.units, 0);
    assert.equal(computed, declaredUnits.get(group.id), `credit-unit total mismatch for ${group.id}`);
  }
  assert.equal(
    catalog.curriculum.courses.reduce((sum, course) => sum + course.units, 0),
    creditSummary.totalMinimumUnits
  );
  assert.equal(catalog.curriculum.courses.filter(course => course.id === "me-electives").length, 1);
  assert.equal(catalog.curriculum.courses.some(course => course.id === "me-elective-1" || course.id === "me-elective-2"), false);
  assert.equal(catalog.curriculum.electiveOptions.length, 5);
  assert.equal(catalog.curriculum.programChoices.length, 3);
  for (const topic of [
    ...catalog.licensure.professionalPracticeTopics,
    ...catalog.licensure.engineeringEconomicsTopics
  ]) {
    assert.ok(prcGroupIds.has(topic.prcGroupId), `unknown PRC group for ${topic.id}`);
  }

  for (const course of catalog.curriculum.courses) {
    assert.ok(groupIds.has(course.groupId), `unknown group for course ${course.id}`);
    assert.ok(Array.isArray(course.prerequisiteIds));
    assert.ok(["reviewer-recommended", "not-specified-in-this-catalog"].includes(course.prerequisiteStatus));
  }
  assertAcyclic(catalog.curriculum.courses);
});

test("CHED courses and PRC examination groups remain distinct and correctly weighted", () => {
  const groups = catalog.licensure.examinationGroups;
  assert.equal(groups.length, 3);
  assert.equal(groups.reduce((sum, group) => sum + group.weightPercent, 0), 100);
  for (const group of groups) {
    assert.ok(group.competencies.length > 0);
    uniqueIds(group.competencies, `PRC competency in ${group.id}`);
  }
  assert.ok(catalog.curriculum.courses.some(course => course.id === "calculus-1"));
  assert.ok(catalog.curriculum.courses.some(course => course.id === "machine-design-1"));
  assert.ok(catalog.curriculum.courses.some(course => course.id === "power-plant-design-renewable-energy"));
  const powerPlantCompetencies = new Set(
    catalog.licensure.examinationGroups[2].competencies.map(competency => competency.id)
  );
  assert.ok(powerPlantCompetencies.has("refrigeration-engineering-application"));
  assert.ok(powerPlantCompetencies.has("air-conditioning"));
  assert.notEqual(
    catalog.curriculum.groups.map(group => group.id).join("|"),
    groups.map(group => group.id).join("|")
  );
});

test("PRC TOS subject totals preserve six-column values and difficulty-summary discrepancies", () => {
  const expected = {
    "prc-mathematics-economics-basic-sciences": {
      columns: { knowledge: 28, comprehension: 22, application: 31, analysis: 19, synthesis: 0, evaluation: 0 },
      difficulty: { easy: 50, moderate: 31, difficult: 19 },
      sections: [["mathematics", 32, 24], ["analytic-geometry", 12, 8], ["engineering-economics-me-law-code-ethics", 15, 14], ["chemistry", 12, 8], ["physics", 10, 10], ["strength-of-materials", 9, 14], ["thermodynamics", 6, 12], ["fluid-mechanics", 4, 10]],
      weightTotal: 100,
      status: "matches-diagnostic-grouping"
    },
    "prc-machine-design-materials-shop-practice": {
      columns: { knowledge: 32, comprehension: 31, application: 19, analysis: 18, synthesis: 0, evaluation: 0 },
      difficulty: { easy: 63, moderate: 19, difficult: 18 },
      sections: [["kinematics", 12, 2.38], ["machine-design", 81, 25], ["shop-machinery", 3, 0.96], ["shop-practice", 4, 0.96]],
      weightTotal: 30,
      status: "matches-diagnostic-grouping"
    },
    "prc-power-plant-engineering": {
      columns: { knowledge: 13, comprehension: 34, application: 35, analysis: 14, synthesis: 1, evaluation: 3 },
      difficulty: { easy: 54, moderate: 36, difficult: 10 },
      derived: { easy: 47, moderate: 35, difficult: 18 },
      difference: { easy: -7, moderate: -1, difficult: 8 },
      sections: [["power-plant-elements", 11, 3.8], ["power-plant-design", 24, 7.6], ["industrial-plant-engineering", 13, 4.56], ["industrial-plant-design", 24, 9.12], ["refrigeration-engineering-application", 10, 3.8], ["air-conditioning", 18, 6.12]],
      weightTotal: 35,
      status: "source-discrepancy"
    }
  };
  assert.equal(catalog.licensure.examinationGroups.length, 3);
  for (const group of catalog.licensure.examinationGroups) {
    const source = group.tosSourceTotals;
    const expectedGroup = expected[group.id];
    assert.ok(source, `missing source TOS totals for ${group.id}`);
    assert.ok(expectedGroup, `unexpected PRC group ${group.id}`);
    assert.equal(source.itemCount, 100);
    assert.equal(source.classificationColumnTotals && Object.values(source.classificationColumnTotals)
      .reduce((sum, count) => sum + count, 0), 100);
    assert.equal(Object.values(source.difficultySummary).reduce((sum, count) => sum + count, 0), 100);
    assert.deepEqual(
      source.sourceSections.map(section => [section.id, section.itemCount, section.sourceWeightPercent]),
      expectedGroup.sections,
      `raw TOS section item and weight allocations must be preserved for ${group.id}`
    );
    assert.equal(source.sourceWeightColumnTotal, expectedGroup.weightTotal);
    assert.equal(source.sourceWeightNote.length > 0, true);
    assert.equal(new Set(source.sourceSections.map(section => section.id)).size, source.sourceSections.length);
    assert.equal(source.sourceSections.reduce((sum, section) => sum + section.itemCount, 0), source.itemCount);
    assert.deepEqual(source.classificationColumnTotals, expectedGroup.columns);
    assert.deepEqual(source.difficultySummary, expectedGroup.difficulty);
    assert.equal(source.difficultyReconciliation.status, expectedGroup.status);
    assert.equal(source.difficultyReconciliation.rule.length > 0, true);
    const derived = {
      easy: source.classificationColumnTotals.knowledge + source.classificationColumnTotals.comprehension,
      moderate: source.classificationColumnTotals.application,
      difficult: source.classificationColumnTotals.analysis + source.classificationColumnTotals.synthesis + source.classificationColumnTotals.evaluation
    };
    assert.deepEqual(source.difficultyReconciliation.derivedFromColumns, expectedGroup.derived ?? expectedGroup.difficulty);
    const difference = {
      easy: derived.easy - source.difficultySummary.easy,
      moderate: derived.moderate - source.difficultySummary.moderate,
      difficult: derived.difficult - source.difficultySummary.difficult
    };
    assert.deepEqual(source.difficultyReconciliation.differenceDerivedMinusPublished, expectedGroup.difference ?? { easy: 0, moderate: 0, difficult: 0 });
    assert.deepEqual(difference, source.difficultyReconciliation.differenceDerivedMinusPublished);
    if (source.difficultyReconciliation.status === "source-discrepancy") {
      assert.ok(source.difficultyReconciliation.note?.length > 0);
      assert.notDeepEqual(derived, source.difficultySummary);
    } else {
      assert.deepEqual(derived, source.difficultySummary);
    }
    assert.ok(source.sourcePageRange.length === 2 && source.sourcePageRange[0] <= source.sourcePageRange[1]);
  }
});

test("every generated-problem topic and MCQ bank has exactly one primary classification", () => {
  const courseIds = new Set(catalog.curriculum.courses.map(course => course.id));
  const prcIds = new Set(catalog.licensure.examinationGroups.map(group => group.id));
  const allEntries = [
    ...catalog.contentCrosswalk.generatedProblemTopics,
    ...catalog.contentCrosswalk.multipleChoiceBanks
  ];
  for (const entry of allEntries) {
    assert.ok(courseIds.has(entry.primaryCourseId), `${entry.contentId} has unknown primary course`);
    assert.ok(Array.isArray(entry.secondaryCourseIds));
    assert.ok(Array.isArray(entry.prcGroupIds));
    for (const id of entry.secondaryCourseIds) assert.ok(courseIds.has(id));
    for (const id of entry.prcGroupIds) assert.ok(prcIds.has(id));
  }
  assertExactCrosswalk(catalog.contentCrosswalk.generatedProblemTopics, TOPIC_MANIFEST, "topic");
  assertExactCrosswalk(catalog.contentCrosswalk.multipleChoiceBanks, MCQ_MANIFEST, "MCQ bank");
});

test("Civil Service Exam banks remain supplemental, not falsely labeled as BSME or MELE coverage", () => {
  const cseBanks = catalog.contentCrosswalk.multipleChoiceBanks.filter(
    entry => entry.contentId.startsWith("mcq_cse_")
  );
  assert.ok(cseBanks.length > 0);
  for (const entry of cseBanks) {
    assert.equal(entry.classification, "external-supplemental-bank");
    assert.equal(entry.primaryCourseId, "supplemental-general-education");
    assert.deepEqual(entry.prcGroupIds, []);
  }
});


test("CHED program outcomes are registered with exact source provenance and no implied coverage", () => {
  const register = catalog.programOutcomes;
  assert.equal(register.schemaVersion, 1);
  assert.equal(register.sourceId, "ched-cmo-97-2017");
  assert.deepEqual(register.sourceSections, ["Article IV, Section 6.2", "Annex II (2018 Sample BSME Curriculum Map)"]);
  assert.equal(register.items.length, 12);
  const ids = uniqueIds(register.items, "CHED BSME program outcome");
  assert.deepEqual(
    register.items.map(item => item.code),
    ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"]
  );
  for (const item of register.items) {
    assert.ok(ids.has(item.id));
    assert.equal(item.id, `ched-bsme-po-${item.code}`);
    assert.equal(item.sourceSection, "Article IV, Section 6.2");
    assert.equal(item.coverageStatus, "unmapped");
    assert.ok(item.statement.endsWith("."));
  }
  assert.match(register.coveragePolicy, /not evidence of attainment/i);
});


test("CHED Annex II maps every sample course to stable program outcomes without claiming attainment", () => {
  const register = catalog.programOutcomes;
  const mappings = register.courseMappings;
  const mappingIds = uniqueIds(mappings, "CHED Annex II course mapping");
  const courseIds = new Set(catalog.curriculum.courses.map(course => course.id));
  const outcomeIds = new Set(register.items.map(item => item.id));
  const sampleCourseIds = catalog.curriculum.courses
    .filter(course => course.sourceStatus?.startsWith("ched-sample"))
    .map(course => course.id);
  const mappedCourseIds = new Set();

  assert.equal(mappings.length, 65);
  for (const mapping of mappings) {
    assert.ok(mappingIds.has(mapping.id));
    assert.equal(mapping.sourceSection, "Annex II");
    assert.ok(mapping.sourceCourseGroup.length > 0);
    assert.ok(mapping.sourceCourseLabel.length > 0);
    assert.ok(mapping.courseIds.length > 0);
    for (const courseId of mapping.courseIds) {
      assert.ok(courseIds.has(courseId), "unknown Annex II course ID " + courseId);
      mappedCourseIds.add(courseId);
    }
    for (const link of mapping.outcomeLinks) {
      assert.ok(outcomeIds.has(link.outcomeId), "unknown program outcome " + link.outcomeId);
      if (["I", "E", "D"].includes(link.sourceCode)) {
        const expected = { I: "introductory", E: "enabling", D: "demonstrating" }[link.sourceCode];
        assert.equal(link.relationship, expected);
        assert.equal(link.relationshipStatus, undefined);
      } else {
        assert.equal(link.sourceCode, "L");
        assert.equal(link.outcomeId, "ched-bsme-po-l");
        assert.equal(link.relationship, undefined);
        assert.equal(link.relationshipStatus, "unresolved-source-anomaly");
      }
    }
  }
  assert.deepEqual([...mappedCourseIds].sort(), [...sampleCourseIds].sort());
  for (const item of register.items) {
    assert.equal(item.courseMappingStatus, "mapped");
    assert.equal(item.coverageStatus, "unmapped");
    assert.ok(mappings.some(mapping =>
      mapping.outcomeLinks.some(link => link.outcomeId === item.id && ["I", "E", "D"].includes(link.sourceCode))
    ), "outcome lacks an I/E/D curriculum link: " + item.id);
  }

  const discrepancies = uniqueIds(register.sourceDiscrepancies, "CHED source discrepancy");
  for (const id of [
    "technopreneurship-course-group",
    "control-engineering-laboratory-component",
    "me-elective-components",
    "me-elective-outcome-l-mark",
    "grouped-general-education-slots",
    "grouped-pe-nstp-slots"
  ]) assert.ok(discrepancies.has(id), "missing source reconciliation " + id);

  const electiveLinks = mappings.filter(mapping => mapping.componentId?.startsWith("elective-"));
  assert.deepEqual(electiveLinks.map(mapping => mapping.componentId).sort(), ["elective-1", "elective-2"]);
  assert.ok(mappings.some(mapping =>
    mapping.courseIds.includes("control-engineering") && mapping.componentId === "laboratory"
  ));
  assert.equal(
    catalog.curriculum.courses.find(course => course.id === "supplemental-general-education").sourceStatus,
    "supplemental-not-ched-core"
  );
});


test("CHED Annex II outcome progression retains the source-level distribution and Integrative evidence gaps", () => {
  const register = catalog.programOutcomes;
  const expected = {
    a: [39, 12, 22, 5, 0], b: [10, 5, 4, 1, 0], c: [12, 1, 5, 6, 0],
    d: [19, 15, 3, 1, 0], e: [21, 3, 13, 5, 0], f: [8, 4, 3, 1, 0],
    g: [13, 6, 5, 2, 0], h: [12, 7, 3, 2, 0], i: [8, 8, 0, 0, 0],
    j: [14, 10, 4, 0, 0], k: [13, 9, 3, 1, 0], l: [5, 2, 1, 0, 2]
  };
  const actual = Object.fromEntries(register.items.map(item => [item.code, [0, 0, 0, 0, 0]]));
  for (const mapping of register.courseMappings) {
    for (const link of mapping.outcomeLinks) {
      const counts = actual[link.outcomeId.slice(-1)];
      counts[0] += 1;
      if (link.sourceCode === "I") counts[1] += 1;
      else if (link.sourceCode === "E") counts[2] += 1;
      else if (link.sourceCode === "D") counts[3] += 1;
      else if (link.sourceCode === "L" && link.relationshipStatus === "unresolved-source-anomaly") counts[4] += 1;
      else assert.fail(`Unexpected Annex II source code for ${link.outcomeId}: ${link.sourceCode}`);
    }
  }
  assert.deepEqual(actual, expected);
  for (const code of ["i", "j", "l"]) assert.equal(actual[code][3], 0);
  for (const item of register.items) assert.equal(item.coverageStatus, "unmapped");

  const project1 = register.courseMappings.find(mapping => mapping.id === "ched-annex-ii-me-project-study-1");
  const project2 = register.courseMappings.find(mapping => mapping.id === "ched-annex-ii-me-project-study-2");
  const projectOutcomeCodes = ["a", "b", "c", "d", "f", "g", "k"];
  assert.deepEqual(project1.outcomeLinks.map(link => link.outcomeId.slice(-1)), projectOutcomeCodes);
  assert.ok(project1.outcomeLinks.every(link => link.sourceCode === "E"));
  assert.deepEqual(project2.outcomeLinks.map(link => link.outcomeId.slice(-1)), projectOutcomeCodes);
  assert.ok(project2.outcomeLinks.every(link => link.sourceCode === "D"));
});

test("CHED Statics course outcomes retain partial knowledge mappings and explicit evidence gaps", () => {
  const course = catalog.curriculum.courses.find(item => item.id === "statics-rigid-bodies");
  assert.ok(course);
  const outcomes = course.courseLearningOutcomes;
  assert.equal(outcomes.length, 5);
  const ids = uniqueIds(outcomes, "CHED Statics course outcome");
  assert.deepEqual(
    outcomes.map(item => item.id),
    [
      "ched-bsme-statics-clo-1",
      "ched-bsme-statics-clo-2",
      "ched-bsme-statics-clo-3",
      "ched-bsme-statics-clo-4",
      "ched-bsme-statics-clo-5"
    ]
  );
  const staticsTopicIds = new Set(MESL_STATICS_TOPICS.map(topic => topic.id));
  const dynamicsTopicIds = new Set(MESL_DYNAMICS_TOPICS.map(topic => topic.id));
  const meslCourse = catalog.curriculum.meslCurriculum.courses.find(item => item.id === "mesl-statics");
  assert.ok(meslCourse);
  const moduleIds = new Set(meslCourse.modules.map(module => module.id));

  for (const outcome of outcomes) {
    assert.ok(ids.has(outcome.id));
    assert.equal(outcome.sourceId, "ched-cmo-97-2017");
    assert.equal(outcome.sourceSection, "Annex III — Course Specification: Statics of Rigid Bodies");
    assert.equal(outcome.knowledgeMapping.status, outcome.id === "ched-bsme-statics-clo-1" ? "knowledge-backed" : "partial");
    assert.equal(outcome.knowledgeMapping.basis, "reviewer-audit");
    assert.equal(outcome.knowledgeMapping.meslCourseId, "mesl-statics");
    assert.equal(
      outcome.assessmentMapping.status,
      outcome.id === "ched-bsme-statics-clo-1" ? "assessment-backed" : "unmapped"
    );
    assert.deepEqual(
      outcome.assessmentMapping.assessmentModelIds,
      outcome.id === "ched-bsme-statics-clo-1"
        ? ["mesl-statics-vector-dot-product", "mesl-statics-vector-cross-product"]
        : []
    );
    assert.equal(outcome.learnerEvidenceStatus, "not-validated");
    assert.equal(outcome.coverageStatus, "unmapped");
    if (outcome.id === "ched-bsme-statics-clo-1") assert.deepEqual(outcome.knowledgeMapping.gapNotes, []);
    else assert.ok(outcome.knowledgeMapping.gapNotes.length > 0);
    for (const moduleId of outcome.knowledgeMapping.moduleIds) {
      assert.ok(moduleIds.has(moduleId), "unknown MESL Statics module " + moduleId);
    }
    for (const topicId of outcome.knowledgeMapping.topicIds) {
      assert.ok(staticsTopicIds.has(topicId), "unknown MESL Statics topic " + topicId);
    }
  }

  const clo1 = outcomes.find(item => item.id === "ched-bsme-statics-clo-1");
  const forceEquilibrium = meslCourse.modules.find(module => module.id === "force-equilibrium");
  assert.ok(forceEquilibrium);
  assert.ok(forceEquilibrium.topics.includes("Three-dimensional vector dot and cross products (force–displacement work and position–force moment)"));
  assert.ok(forceEquilibrium.learningOutcomes.includes("Compute force–displacement dot products and right-handed position–force cross products in a common Cartesian frame"));
  assert.ok(forceEquilibrium.assessmentPatterns.some(pattern => /deterministic 3D vector dot\/cross method-selection and numerical MCQs.*implemented; learner evidence not validated/i.test(pattern)));
  assert.deepEqual(forceEquilibrium.knowledgeTopicIds, [
    "mesl-statics-vector-dot-product",
    "mesl-statics-vector-cross-product"
  ]);
  assert.equal(clo1.knowledgeMapping.status, "knowledge-backed");
  assert.ok(clo1.knowledgeMapping.topicIds.includes("mesl-statics-vector-dot-product"));
  assert.ok(clo1.knowledgeMapping.topicIds.includes("mesl-statics-vector-cross-product"));
  const clo2 = outcomes.find(item => item.id === "ched-bsme-statics-clo-2");
  assert.ok(clo2.knowledgeMapping.gapNotes.some(note => /three-dimensional structural equilibrium/i.test(note)));
  assert.deepEqual(clo2.assessmentMapping.relatedButNotDirectAssessmentModelIds, ["mesl-statics-moment-of-force"]);
  const clo3 = outcomes.find(item => item.id === "ched-bsme-statics-clo-3");
  assert.ok(clo3.knowledgeMapping.gapNotes.some(note => /wedge friction and belt\/capstan friction/i.test(note)));
  const clo4 = outcomes.find(item => item.id === "ched-bsme-statics-clo-4");
  assert.ok(clo4.knowledgeMapping.gapNotes.some(note => /center-of-gravity model/i.test(note)));
  const clo5 = outcomes.find(item => item.id === "ched-bsme-statics-clo-5");
  assert.ok(clo5.knowledgeMapping.relatedOutOfCourseTopicIds.every(id => dynamicsTopicIds.has(id)));
  assert.ok(clo5.knowledgeMapping.relatedOutOfCourseTopicIds.every(id => !staticsTopicIds.has(id)));
  assert.ok(clo5.knowledgeMapping.gapNotes.some(note => /not counted as Statics course coverage/i.test(note)));
});


test("MESL module knowledge crosswalk accounts for every typed topic without claiming validated coverage", () => {
  const mesl = catalog.curriculum.meslCurriculum;
  const modules = [...mesl.foundations, ...mesl.courses, ...mesl.professionalPracticeTopics].flatMap(item => item.modules);
  const typedTopics = [
    ...MESL_ALGEBRA_TOPICS, ...MESL_TRIGONOMETRY_TOPICS, ...MESL_GEOMETRY_TOPICS,
    ...MESL_STATISTICS_TOPICS, ...MESL_DIFFERENTIAL_CALCULUS_TOPICS, ...MESL_INTEGRAL_CALCULUS_TOPICS,
    ...MESL_DIFFERENTIAL_EQUATIONS_TOPICS, ...MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS,
    ...MESL_ADVANCED_ANALYSIS_TOPICS, ...MESL_STATICS_TOPICS, ...MESL_DYNAMICS_TOPICS,
    ...MESL_STRENGTH_TOPICS, ...MESL_ENGINEERING_ECONOMICS_TOPICS
  ];
  const typedIds = typedTopics.map(topic => topic.id);
  assert.equal(modules.length, 42);
  assert.equal(new Set(typedIds).size, typedIds.length, "typed MESL topic IDs must be unique");
  const candidateIds = modules.flatMap(module => {
    assert.ok(Array.isArray(module.candidateKnowledgeTopicIds), module.id + " needs an explicit candidate mapping disposition");
    assert.ok(["candidate", "unmapped"].includes(module.knowledgeMappingStatus), module.id + " has an unsupported mapping status");
    assert.equal(module.knowledgeMappingStatus, module.candidateKnowledgeTopicIds.length ? "candidate" : "unmapped");
    assert.equal(new Set(module.candidateKnowledgeTopicIds).size, module.candidateKnowledgeTopicIds.length);
    return module.candidateKnowledgeTopicIds;
  });
  assert.equal(new Set(candidateIds).size, candidateIds.length, "a typed topic must not be assigned to multiple MESL outline modules");
  assert.deepEqual([...candidateIds].sort(), [...typedIds].sort(), "every typed MESL topic must have one explicit candidate module mapping");
  assert.equal(candidateIds.length, 158);
  assert.equal(modules.filter(module => module.knowledgeMappingStatus === "unmapped").length, 13);
});


test("legacy MESL topic candidates resolve without being counted as typed coverage", () => {
  const modules = [
    ...catalog.curriculum.meslCurriculum.foundations,
    ...catalog.curriculum.meslCurriculum.courses,
    ...catalog.curriculum.meslCurriculum.professionalPracticeTopics
  ].flatMap(item => item.modules);
  const timeValue = modules.find(module => module.id === "time-value");
  assert.ok(timeValue);
  assert.equal(timeValue.knowledgeMappingStatus, "unmapped");
  assert.deepEqual(timeValue.candidateLegacyTopicIds, ["engineering_economics_cash_flow_equivalence"]);
  assert.equal(timeValue.legacyKnowledgeMappingStatus, "candidate");
  assert.ok(TOPIC_MANIFEST.some(topic => topic.id === "engineering_economics_cash_flow_equivalence"));
});


test("MESL outcome candidate mappings account for all 107 authored outcomes", () => {
  const modules = [...catalog.curriculum.meslCurriculum.foundations, ...catalog.curriculum.meslCurriculum.courses, ...catalog.curriculum.meslCurriculum.professionalPracticeTopics].flatMap(item => item.modules);
  const typedIds = new Set([
    ...MESL_ALGEBRA_TOPICS, ...MESL_TRIGONOMETRY_TOPICS, ...MESL_GEOMETRY_TOPICS,
    ...MESL_STATISTICS_TOPICS, ...MESL_DIFFERENTIAL_CALCULUS_TOPICS, ...MESL_INTEGRAL_CALCULUS_TOPICS,
    ...MESL_DIFFERENTIAL_EQUATIONS_TOPICS, ...MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS,
    ...MESL_ADVANCED_ANALYSIS_TOPICS, ...MESL_STATICS_TOPICS, ...MESL_DYNAMICS_TOPICS,
    ...MESL_STRENGTH_TOPICS, ...MESL_ENGINEERING_ECONOMICS_TOPICS
  ].map(topic => topic.id));
  const legacyIds = new Set(TOPIC_MANIFEST.map(topic => topic.id));
  let outcomeCount = 0, unmappedCount = 0;
  for (const module of modules) {
    assert.equal(module.candidateOutcomeMappings.length, module.learningOutcomes.length, module.id + " needs one mapping disposition per outcome");
    const seenIndices = new Set();
    for (const mapping of module.candidateOutcomeMappings) {
      outcomeCount += 1;
      assert.equal(mapping.outcomeId, module.id + ":outcome:" + (mapping.sourceOutcomeIndex + 1));
      assert.ok(mapping.sourceOutcomeIndex >= 0 && mapping.sourceOutcomeIndex < module.learningOutcomes.length);
      assert.equal(seenIndices.has(mapping.sourceOutcomeIndex), false, module.id + " has a duplicate outcome index");
      seenIndices.add(mapping.sourceOutcomeIndex);
      assert.ok(["candidate", "unmapped"].includes(mapping.status));
      assert.ok(mapping.candidateKnowledgeTopicIds.every(id => typedIds.has(id)));
      assert.ok(mapping.candidateLegacyTopicIds.every(id => legacyIds.has(id)));
      assert.ok(mapping.candidateKnowledgeTopicIds.every(id => module.candidateKnowledgeTopicIds.includes(id)));
      assert.ok(mapping.candidateLegacyTopicIds.every(id => (module.candidateLegacyTopicIds ?? []).includes(id)));
      assert.equal(mapping.status, mapping.candidateKnowledgeTopicIds.length || mapping.candidateLegacyTopicIds.length ? "candidate" : "unmapped");
      if (mapping.status === "unmapped") unmappedCount += 1;
    }
    assert.equal(seenIndices.size, module.learningOutcomes.length);
  }
  assert.equal(outcomeCount, 107);
  const derivativeApplications = modules.find(module => module.id === "derivative-applications");
  const stationaryPointOutcome = derivativeApplications.candidateOutcomeMappings.find(mapping => mapping.outcomeId === "derivative-applications:outcome:4");
  assert.equal(stationaryPointOutcome.status, "candidate");
  assert.deepEqual(stationaryPointOutcome.candidateKnowledgeTopicIds, [
    "mesl-calculus-bounded-optimization",
    "mesl-calculus-fixed-perimeter-rectangle-optimization"
  ]);
  const identities = modules.find(module => module.id === "identities-applications");
  const dimensionRecoveryOutcome = identities.candidateOutcomeMappings.find(mapping => mapping.outcomeId === "identities-applications:outcome:2");
  assert.equal(dimensionRecoveryOutcome.status, "candidate");
  assert.deepEqual(dimensionRecoveryOutcome.candidateKnowledgeTopicIds, [
    "mesl-trig-inclined-member-vertical-projection",
    "mesl-trig-inclined-member-horizontal-projection"
  ]);
  assert.equal(unmappedCount, 24);
});


test("MESL professional-practice sources resolve to authoritative records", () => {
  const mesl = catalog.curriculum.meslCurriculum;
  const registry = mesl.sourceRegistry;
  const sourceIds = uniqueIds(registry, "MESL source registry");
  assert.equal(registry.length, 6);
  for (const source of registry) {
    assert.ok(source.title.trim());
    assert.ok(source.issuingBody.trim());
    assert.ok(source.sourceUrls.length > 0);
    assert.ok(source.sourceUrls.every(item => item.url.startsWith("https://")));
    assert.ok(source.notes.trim());
  }
  for (const topic of mesl.professionalPracticeTopics) {
    assert.ok(sourceIds.has(topic.sourceId), topic.id + " has an unresolved primary source");
    assert.ok((topic.relatedSourceIds ?? []).every(id => sourceIds.has(id)), topic.id + " has an unresolved related source");
  }
  const ra8495 = registry.find(source => source.id === "prc-ra-8495");
  assert.ok(ra8495.sourceUrls.some(item => item.url.includes("prc.gov.ph")));
  const irr = registry.find(source => source.id === "prc-ra-8495-irr");
  assert.ok(irr.sourceUrls.some(item => item.url.includes("elibrary.judiciary.gov.ph")));
  const ethics = registry.find(source => source.id === "prc-code-me-ethics");
  assert.equal(ethics.currentnessStatus, "not-assessed");
  const civilCode = registry.find(source => source.id === "ra-386-civil-code");
  assert.ok(civilCode.sourceUrls.some(item => item.url.includes("officialgazette.gov.ph")));
  const progression = registry.find(source => source.id === "prc-prbme-resolution-08-2021");
  assert.equal(progression.effectiveDate, "2021-08-17");
  assert.equal(progression.currentnessStatus, "not-assessed");
  assert.match(progression.notes, /Level 7 PME outcomes, not undergraduate BSME\/MESL learning outcomes/);
  const mechanicalCode = registry.find(source => source.id === "psme-me-code-2012");
  assert.equal(mechanicalCode.edition, "2012");
  assert.equal(mechanicalCode.currentnessStatus, "edition-confirmed-currentness-unverified");
  assert.equal(mechanicalCode.accessStatus, "publisher-listed-access-not-verified");
  assert.ok(mechanicalCode.sourceUrls.some(item => item.url.includes("foi.gov.ph")));
  const contracts = mesl.courses.find(course => course.id === "mesl-contracts-laws-ethics");
  assert.deepEqual(contracts.relatedProfessionalPracticeTopicIds, [
    "philippine-mechanical-engineering-act",
    "code-of-ethics-mechanical-engineers",
    "obligations-and-contracts"
  ]);
  const codeCourse = mesl.courses.find(course => course.id === "mesl-bsme-code");
  assert.deepEqual(codeCourse.relatedProfessionalPracticeTopicIds, ["mechanical-engineering-code"]);
});


test("catalog mcq_ crosswalk ids match the MCQ registry manifest", () => {
  const crosswalkEntries = [
    ...catalog.contentCrosswalk.generatedProblemTopics,
    ...catalog.contentCrosswalk.multipleChoiceBanks,
  ];
  const allCrosswalkIds = crosswalkEntries.map(item => item.contentId);
  const crosswalkMcqIds = allCrosswalkIds.filter(id => id.startsWith("mcq_"));

  for (const entry of MCQ_MANIFEST) {
    const count = allCrosswalkIds.filter(id => id === entry.id).length;
    assert.equal(count, 1, `manifest id ${entry.id} must have exactly one crosswalk entry`);
  }

  const manifestIds = new Set(MCQ_MANIFEST.map(entry => entry.id));
  for (const id of crosswalkMcqIds) {
    assert.ok(manifestIds.has(id), `crosswalk mcq_ id ${id} is not defined by the manifest`);
  }

  assert.equal(
    new Set(crosswalkMcqIds).size,
    crosswalkMcqIds.length,
    "mcq_ crosswalk ids must be unique"
  );
});

test("time-value topic-registry candidate is present in the shared knowledge graph exactly once", async () => {
  const graph = await loadCurriculumKnowledgeGraph();
  const topicNodes = graph.views.topic.nodes.filter(node => node.id === "topic:engineering_economics_cash_flow_equivalence");
  const modelNodes = graph.views.model.nodes.filter(node => node.label === "Engineering Economics: Cash-Flow Equivalence");
  assert.equal(topicNodes.length, 1);
  assert.equal(modelNodes.length, 1);
});

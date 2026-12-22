import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildCurriculumExplorerModel, filterCurriculumCourses } from "../src/ui/curriculum_explorer_view.js";

const catalog = JSON.parse(readFileSync(new URL("../src/curriculum/catalog.json", import.meta.url), "utf8"));
const model = buildCurriculumExplorerModel(catalog);

test("explorer summary reconciles CHED units and separates supplemental content", () => {
  assert.equal(model.totalUnits, 172);
  assert.equal(model.technicalUnits, 122);
  assert.equal(model.nontechnicalUnits, 50);
  assert.equal(model.sampleCourseCount, 67);
  assert.equal(model.courses.length, 67);
  assert.equal(model.foundationCount, catalog.curriculum.foundationalSupplement.length);
  assert.equal(model.generatedProblemTopicCount, catalog.contentCrosswalk.generatedProblemTopics.length);
  assert.equal(model.mcqBankCount, catalog.contentCrosswalk.multipleChoiceBanks.filter(item => item.classification === "repository-mcq-bank").length);
  assert.equal(model.externalSupplementalBankCount, catalog.contentCrosswalk.multipleChoiceBanks.filter(item => item.classification === "external-supplemental-bank").length);
  assert.equal(model.groups.reduce((sum, group) => sum + group.courses.length, 0), model.courses.length);
  assert.equal(model.groups.reduce((sum, group) => sum + group.units, 0), model.totalUnits);
  assert.equal(model.courses.some(course => course.mcqItems.some(item => item.classification === "external-supplemental-bank")), false);
});

test("every course has one valid and explicitly classified PRC mapping", () => {
  const courseIds = catalog.curriculum.courses.map(course => course.id).sort();
  const mappingIds = catalog.curriculumToLicensure.map(mapping => mapping.courseId).sort();
  assert.deepEqual(mappingIds, courseIds);
  assert.equal(new Set(mappingIds).size, mappingIds.length);

  const groups = new Map(catalog.licensure.examinationGroups.map(group => [group.id, new Set(group.competencies.map(item => item.id))]));
  for (const mapping of catalog.curriculumToLicensure) {
    for (const groupId of mapping.prcGroupIds) assert.ok(groups.has(groupId), "unknown PRC group " + groupId);
    for (const competencyId of mapping.competencyIds) {
      assert.ok(mapping.prcGroupIds.some(groupId => groups.get(groupId)?.has(competencyId)), "unknown competency " + mapping.courseId + ":" + competencyId);
    }
    if (mapping.status === "direct") {
      assert.ok(mapping.prcGroupIds.length > 0);
      assert.ok(mapping.competencyIds.length > 0);
    } else if (mapping.status === "related") {
      assert.ok(mapping.prcGroupIds.length > 0);
      assert.ok(mapping.competencyIds.length > 0);
      assert.ok(mapping.notes.length > 0);
    } else {
      assert.deepEqual(mapping.prcGroupIds, []);
      assert.deepEqual(mapping.competencyIds, []);
    }
  }

  assert.equal(model.directPrcCourseCount, catalog.curriculumToLicensure.filter(mapping => mapping.status === "direct" && model.courses.some(course => course.id === mapping.courseId)).length);
  assert.equal(model.relatedPrcCourseCount, catalog.curriculumToLicensure.filter(mapping => mapping.status === "related" && model.courses.some(course => course.id === mapping.courseId)).length);
});

test("MESL, MELE, content, and search filters return the intended course sets", () => {
  const mesl = catalog.curriculum.integrativeScopes.find(scope => scope.id === "mesl-bsme-integrative");
  assert.ok(mesl);
  assert.deepEqual(
    filterCurriculumCourses(model.courses, "mesl", "").map(course => course.id).sort(),
    [...new Set(catalog.curriculum.meslCurriculum.courses.flatMap(course => course.relatedCatalogCourseIds))].sort()
  );
  assert.ok(filterCurriculumCourses(model.courses, "mele-direct", "").every(course => course.prcStatus === "direct"));
  assert.ok(filterCurriculumCourses(model.courses, "mele-related", "").every(course => course.prcStatus === "related"));
  assert.ok(filterCurriculumCourses(model.courses, "content-available", "").every(course => course.hasContent));
  assert.ok(filterCurriculumCourses(model.courses, "content-planned", "").every(course => !course.hasContent));
  const thermodynamics = filterCurriculumCourses(model.courses, "all", "thermodynamics");
  assert.ok(thermodynamics.some(course => course.id === "thermodynamics-1"));
  assert.ok(thermodynamics.some(course => course.id === "thermodynamics-2"));
});

test("PRC weights, MESL scope, and recommended prerequisite labels remain coherent", () => {
  assert.equal(model.prcGroups.reduce((sum, group) => sum + group.weightPercent, 0), 100);
  assert.equal(model.meslFoundations.length, catalog.curriculum.integrativeScopes.find(scope => scope.id === "mesl-bsme-integrative").foundationIds.length);
  assert.equal(model.meslCourses.length, catalog.curriculum.meslCurriculum.courses.length);
  assert.equal(model.meslPracticeTopics.length, 4);
  assert.equal(model.meslFoundations.length, 10);
  assert.equal(model.meslStudyReferences.length, catalog.curriculum.meslCurriculum.studyReferences.length);
  assert.ok(model.meslStudyReferences.some(reference => reference.publisher === "OpenStax"));
  assert.ok(model.meslStudyReferences.some(reference => reference.publisher === "MIT OpenCourseWare"));
  assert.ok(model.meslFoundations.find(item => item.id === "plane-solid-geometry").referenceCoverageNote.includes("solid-geometry"));
  const course = model.courses.find(item => item.prerequisiteIds.length > 0);
  if (course) {
    const expected = course.prerequisiteIds.map(id => catalog.curriculum.courses.find(item => item.id === id)?.title ?? id);
    assert.deepEqual(course.prerequisiteTitles, expected);
  }
});

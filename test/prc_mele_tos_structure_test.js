import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = process.cwd();
const inventory = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/prc-mele-tos-structure.json"), "utf8"));

test("PRC MELE TOS inventory preserves the three weighted 100-item sections", () => {
  assert.equal(inventory.sections.length, 3);
  assert.deepEqual(inventory.sections.map(section => section.weightPercent), [30, 35, 35]);
  assert.deepEqual(inventory.sections.map(section => section.itemCount), [100, 100, 100]);
  assert.equal(inventory.sections.reduce((sum, section) => sum + section.weightPercent, 0), 100);
});

test("catalog competencies are kept distinct from the curriculum summary groupings", () => {
  assert.deepEqual(inventory.sections.map(section => section.catalogCompetencyCount), [6, 13, 8]);
  assert.deepEqual(inventory.sections.map(section => section.humanReadableSummaryGroupCount), [4, 6, 8]);
  for (const section of inventory.sections) {
    assert.equal(section.humanReadableSummaryGroups.reduce((sum, group) => sum + group.itemCount, 0), 100);
    assert.equal(section.catalogCompetencyMappingStatus,
      section.id === "power-plant" || section.id === "machine-design" ? "partially-mapped-to-reviewed-official-subtopic" : "unmapped-to-verified-official-subtopic");
  }
  assert.equal(inventory.structuralDiscrepancy.alignmentStatus, "unresolved");
});

test("section cognitive and difficulty distributions reconcile to 100 items", () => {
  for (const section of inventory.sections) {
    assert.equal(Object.values(section.cognitiveDistribution).reduce((sum, value) => sum + value, 0), 100);
    assert.equal(Object.values(section.difficultyDistribution).reduce((sum, value) => sum + value, 0), 100);
    assert.equal(Object.values(section.cognitiveDifficultyReconciliation.reportedDifficulty).reduce((sum, value) => sum + value, 0), 100);
    assert.equal(Object.values(section.cognitiveDifficultyReconciliation.cognitiveImplied).reduce((sum, value) => sum + value, 0), 100);
    assert.deepEqual(section.cognitiveDifficultyReconciliation.reportedDifficulty, section.difficultyDistribution);
  }
});

test("crosswalk counts preserve the group-only and supplemental boundaries", () => {
  assert.equal(inventory.catalogCrosswalk.generatedProblemTopicRows, 66);
  assert.equal(inventory.catalogCrosswalk.multipleChoiceBankRows, 67);
  assert.equal(inventory.catalogCrosswalk.totalContentRows, 133);
  assert.equal(inventory.catalogCrosswalk.prcGroupLinkedRows, 115);
  assert.equal(inventory.catalogCrosswalk.competencyLinkedRows, 9);
  assert.equal(inventory.courseMediatedCandidateAudit.directCompetencyLinksInContentCrosswalk, 9);
  assert.equal(inventory.directTopicRowMappings.length, 9);
  const braytonDirect = inventory.directTopicRowMappings.find(row => row.contentId === "powerplant_design_brayton_ideal");
  assert.deepEqual([braytonDirect.groupId, braytonDirect.competencyId, braytonDirect.tosGroupId, braytonDirect.tosRowId], [
    "prc-power-plant-engineering", "power-plant-design", "2.0", "2.2"
  ]);
  const machineDesignDirect = inventory.directTopicRowMappings.filter(row =>
    row.groupId === "prc-machine-design-materials-shop-practice" && row.competencyId === "machine-design"
  );
  assert.deepEqual(machineDesignDirect.map(row => [row.contentId, row.tosGroupId, row.tosRowId]), [
    ["springs_cantilever_leaf", "2.0", "2.11"],
    ["springs_helical_coil", "2.0", "2.11"],
    ["spur_gears", "2.0", "2.15"],
    ["helical_gears", "2.0", "2.16"],
    ["bevel_gears", "2.0", "2.17"],
    ["keys_shaft_keys", "2.0", "2.13"],
    ["pv_thin_walled_cylinders", "2.0", "2.21"],
    ["shafting_rigidity_torsion", "2.0", "2.12"]
  ]);
  assert.ok(machineDesignDirect.every(row => row.mappingStatus === "reviewed-direct-subtopic-link" && row.courseMediated === false));
  assert.equal(inventory.catalogCrosswalk.supplementalRows, 18);
  assert.deepEqual(inventory.catalogCrosswalk.supplementalBreakdown, { foundationBanks: 8, externalCivilServiceBanks: 10 });
  const markdown = fs.readFileSync(path.join(ROOT, "docs/prc-mele-tos-structure.md"), "utf8");
  const directLinkCount = inventory.endToEndEvidenceMatrixSummary.prcReviewedDirectTopicToTosLinks;
  const groupOnlyCount = inventory.catalogCrosswalk.prcGroupLinkedRows - inventory.catalogCrosswalk.competencyLinkedRows;
  assert.ok(markdown.includes(`| Reviewed direct topic-to-TOS links | ${directLinkCount} | 0 |`));
  assert.ok(markdown.includes(`remaining ${groupOnlyCount} PRC-group-linked rows are group-only`));
});

test("Machine Design and Mathematics printed difficulty totals reconcile with their cognitive totals", () => {
  for (const id of ["machine-design", "mathematics"]) {
    const section = inventory.sections.find(candidate => candidate.id === id);
    assert.equal(section.cognitiveDifficultyReconciliation.status, "consistent");
    assert.deepEqual(section.cognitiveDifficultyReconciliation.difference, { easy: 0, moderate: 0, difficult: 0 });
  }
});
test("Power Plant preserves the official difficulty-versus-cognitive inconsistency instead of deriving it away", () => {
  const power = inventory.sections.find(section => section.id === "power-plant");
  assert.equal(power.cognitiveDifficultyReconciliation.status, "inconsistent");
  assert.deepEqual(power.cognitiveDifficultyReconciliation.cognitiveImplied, { easy: 47, moderate: 35, difficult: 18 });
  assert.deepEqual(power.cognitiveDifficultyReconciliation.reportedDifficulty, { easy: 54, moderate: 36, difficult: 10 });
  assert.deepEqual(power.cognitiveDifficultyReconciliation.difference, { easy: 7, moderate: 1, difficult: -8 });
  assert.match(inventory.difficultyRelationshipNote, /must not be overwritten by a derived distribution/);
});

test("course-to-licensure competency IDs remain separate from verified TOS/content coverage", () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "src/curriculum/catalog.json"), "utf8"));
  const rows = catalog.curriculumToLicensure;
  const withIds = rows.filter(row => row.competencyIds?.length);
  const withoutIds = rows.filter(row => !row.competencyIds?.length);
  const uniqueIds = new Set(rows.flatMap(row => row.competencyIds || []));
  const ambiguous = rows.filter(row =>
    (row.prcGroupIds?.length || 0) > 1 || (row.competencyIds?.length || 0) > 1
  );
  assert.equal(inventory.courseMappingAudit.rows, 68);
  assert.equal(inventory.courseMappingAudit.rowsWithCompetencyIds, withIds.length);
  assert.equal(inventory.courseMappingAudit.rowsWithoutCompetencyIds, withoutIds.length);
  assert.equal(inventory.courseMappingAudit.uniqueCatalogCompetencyIdsReferenced, uniqueIds.size);
  assert.equal(inventory.courseMappingAudit.ambiguousRows.length, ambiguous.length);
  assert.equal(inventory.courseMappingAudit.unmappedCatalogCompetencies.length, 5);
  for (const section of inventory.sections) {
    const groupId = section.catalogExamGroup.id;
    for (const competency of section.catalogExamGroup.competencies) {
      const matches = rows.filter(row =>
        row.prcGroupIds?.includes(groupId) && row.competencyIds?.includes(competency.id)
      );
      assert.equal(competency.courseMappingCount, matches.length);
      assert.deepEqual(competency.courseMappingIds, [...new Set(matches.map(row => row.courseId))].sort());
    }
  }
});

test("catalog within-group weights are not silently substituted for official TOS item counts", () => {
  const machine = inventory.sections.find(section => section.id === "machine-design");
  const power = inventory.sections.find(section => section.id === "power-plant");
  const math = inventory.sections.find(section => section.id === "mathematics");
  assert.equal(machine.weightReconciliation.status, "missing-catalog-weights");
  assert.equal(power.weightReconciliation.status, "missing-catalog-weights");
  assert.equal(math.weightReconciliation.status, "mismatch");
  assert.deepEqual(math.weightReconciliation.catalogWeights, [24, 8, 14, 8, 10, 14, 12, 10]);
  assert.deepEqual(math.weightReconciliation.officialSummaryGroupItemCounts, [32, 12, 15, 12, 10, 9, 6, 4]);
  assert.equal(math.weightReconciliation.catalogWeights.reduce((sum, value) => sum + value, 0), 100);
  assert.equal(math.weightReconciliation.officialSummaryGroupItemCounts.reduce((sum, value) => sum + value, 0), 100);
});

test("CHED program outcome course progression is not misrepresented as attainment evidence", () => {
  assert.equal(inventory.programOutcomeAudit.count, 12);
  assert.deepEqual(inventory.programOutcomeAudit.courseMappingStatusCounts, { mapped: 12, unmapped: 0 });
  assert.deepEqual(inventory.programOutcomeAudit.coverageStatusCounts, { mapped: 0, unmapped: 12 });
  assert.equal(inventory.programOutcomeAudit.unmappedCoverageOutcomeIds.length, 12);
});

test("course-mediated content candidates are reproducible but never promoted to validated coverage", () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "src/curriculum/catalog.json"), "utf8"));
  const content = [...catalog.contentCrosswalk.generatedProblemTopics, ...catalog.contentCrosswalk.multipleChoiceBanks];
  const candidates = inventory.courseMediatedCandidateCrosswalk;
  assert.equal(candidates.length, 27);
  assert.equal(inventory.courseMediatedCandidateAudit.competenciesWithCourseMediatedContentCandidates, 16);
  assert.equal(inventory.courseMediatedCandidateAudit.courseMappedCompetenciesWithoutContentCandidates, 6);
  assert.equal(inventory.courseMediatedCandidateAudit.competenciesWithoutCourseMapping, 5);
  assert.equal(inventory.courseMediatedCandidateAudit.candidateContentAssociations, 137);
  for (const candidate of candidates) {
    assert.equal(candidate.validationStatus, "not-validated");
    const mappedRows = catalog.curriculumToLicensure.filter(row =>
      row.prcGroupIds?.includes(candidate.groupId) && row.competencyIds?.includes(candidate.competencyId)
    );
    assert.equal(candidate.courseMappingRowCount, mappedRows.length);
    assert.deepEqual(candidate.courseIds, [...new Set(mappedRows.flatMap(row => [...(row.courseIds || []), ...(row.courseId ? [row.courseId] : [])]))].sort());
    const courseIds = new Set(mappedRows.flatMap(row => [...(row.courseIds || []), ...(row.courseId ? [row.courseId] : [])]));
    const expected = content.filter(item =>
      [...courseIds].some(id => id === item.primaryCourseId || item.secondaryCourseIds?.includes(id)) &&
      item.prcGroupIds?.includes(candidate.groupId)
    ).map(item => item.contentId).sort();
    assert.deepEqual(candidate.candidateContentIds, expected);
    for (const id of candidate.candidateContentIds) assert.ok(content.some(item => item.contentId === id));
  }
  assert.equal(inventory.catalogCrosswalk.competencyLinkedRows, 9);
});

test("course-mediated candidate joins expose group-level gaps and cross-group ambiguities", () => {
  assert.deepEqual(inventory.courseMediatedCandidateAudit.byGroup.map(group => ({
    competenciesWithCandidates: group.competenciesWithCandidates,
    courseMappedCompetenciesWithoutCandidates: group.courseMappedCompetenciesWithoutCandidates,
    competenciesWithoutCourseMapping: group.competenciesWithoutCourseMapping,
    candidateContentAssociations: group.candidateContentAssociations,
    uniqueCandidateContentRows: group.uniqueCandidateContentRows,
    crossGroupCourseMatchedContentAssociations: group.crossGroupCourseMatchedContentAssociations
  })), [
    { competenciesWithCandidates: 5, courseMappedCompetenciesWithoutCandidates: 2, competenciesWithoutCourseMapping: 1, candidateContentAssociations: 31, uniqueCandidateContentRows: 31, crossGroupCourseMatchedContentAssociations: 10 },
    { competenciesWithCandidates: 4, courseMappedCompetenciesWithoutCandidates: 1, competenciesWithoutCourseMapping: 1, candidateContentAssociations: 41, uniqueCandidateContentRows: 41, crossGroupCourseMatchedContentAssociations: 0 },
    { competenciesWithCandidates: 7, courseMappedCompetenciesWithoutCandidates: 3, competenciesWithoutCourseMapping: 3, candidateContentAssociations: 65, uniqueCandidateContentRows: 64, crossGroupCourseMatchedContentAssociations: 0 }
  ]);
  assert.equal(inventory.courseMediatedCandidateAudit.crossGroupCourseMatchedContentAssociations, 10);
  assert.deepEqual(inventory.courseMediatedCandidateAudit.crossGroupCourseMatchBreakdown, {
    supplementalFoundationRows: 8, repositoryTopicRows: 2, otherRows: 0,
    contentIds: [
      "authored_algebra_exponents_radicals_and_logarithms",
      "authored_algebra_functions_domains_composition_inverses",
      "authored_algebra_linear_equations_inequalities_and_absolute_value",
      "authored_algebra_polynomial_operations",
      "authored_algebra_quadratic_equations_and_functions",
      "authored_algebra_ratios_proportions_and_percentages",
      "authored_algebra_real_numbers_and_operations",
      "authored_algebra_scientific_notation",
      "powerplant_design_brayton_ideal",
      "powerplant_design_piping_hydraulics"
    ]
  });
});

test("competency identities are group-scoped where catalog IDs collide", () => {
  assert.equal(inventory.competencyIdentityAudit.catalogCompetencyEntries, 27);
  assert.equal(inventory.competencyIdentityAudit.uniqueCompetencyIds, 26);
  assert.deepEqual(inventory.competencyIdentityAudit.duplicateIds, [{
    id: "thermodynamics",
    groupIds: ["prc-mathematics-economics-basic-sciences", "prc-power-plant-engineering"],
    titles: ["Thermodynamics", "Thermodynamics"],
    note: "The same competency ID is reused in two exam groups; a competency identity must include its PRC group."
  }]);
  assert.equal(inventory.competencyIdentityAudit.ambiguousCourseMappingRows, 4);
  assert.deepEqual(inventory.competencyIdentityAudit.ambiguousCourseIds, ["mechanics-deformable-bodies", "thermodynamics-1", "thermodynamics-2", "heat-transfer"]);
  assert.deepEqual(inventory.competencyIdentityAudit.requiredIdentityKey, ["prcGroupId", "competencyId"]);
});

test("ambiguous course mappings and shared content are not double-counted as independent evidence", () => {
  assert.equal(inventory.courseMediatedCandidateAudit.ambiguousCandidateCompetencies, 5);
  assert.equal(inventory.courseMediatedCandidateAudit.sharedCandidateContentRows, 22);
  assert.equal(inventory.courseMediatedCandidateAudit.sharedCandidateContentAssociations, 44);
  assert.equal(inventory.courseMediatedCandidateAudit.duplicateCandidateAssociations, 22);
  assert.deepEqual(inventory.courseMediatedCandidateAudit.sharedCandidateContentBreakdown.map(row => row.rowCount), [10, 11, 1]);
  for (const candidate of inventory.courseMediatedCandidateCrosswalk.filter(row => row.candidateContentCount > 0 && row.ambiguousCourseIds.length > 0)) {
    assert.equal(candidate.status, "course-mediated-candidate-ambiguous");
    assert.equal(candidate.validationStatus, "not-validated");
  }
});


test("official TOS detailed group and subtopic rows preserve section item totals", () => {
  const expected = {
    "machine-design": [12, 81, 3, 4],
    "power-plant": [11, 24, 13, 24, 10, 18],
    "mathematics": [32, 12, 15, 12, 10, 9, 6, 4]
  };
  for (const section of inventory.sections) {
    const rows = section.officialTosRows;
    assert.deepEqual(rows.map(row => row.itemCount), expected[section.id]);
    assert.equal(rows.reduce((sum, row) => sum + row.itemCount, 0), 100);
    for (const row of rows) if (row.sourcePages) assert.ok(row.sourcePages.every(page => Number.isSafeInteger(page) && page >= 3 && page <= 10));
    assert.ok(rows.every(row => Number.isSafeInteger(row.sourcePage) && row.sourcePage >= 3 && row.sourcePage <= 10));
    for (const row of rows) {
      if (row.subtopics.length) {
        const ids = row.subtopics.map(child => child.id);
        assert.equal(new Set(ids).size, ids.length, section.id + "/" + row.id);
        assert.ok(row.subtopics.every(child => Number.isSafeInteger(child.sourcePage) && child.sourcePage >= 3 && child.sourcePage <= 10 && typeof child.sourceRowLabel === "string" && child.sourceRowLabel.length > 0));
        assert.equal(
          row.subtopics.reduce((sum, child) => sum + (child.itemCount ?? 0), 0),
          row.itemCount,
          section.id + "/" + row.id
        );
      }
    }
  }
  const mathematics = inventory.sections.find(section => section.id === "mathematics");
  const expectedMathSubtopicItems = {
    "1.0": [4, 4, 5, 3, 4, 2, 3, 4, 3],
    "2.0": [4, 2, 2, 4],
    "3.0": [undefined, 3, 1, 3, 2, 2, 1, 1, 1, 1],
    "4.0": [6, 1, 2, 3],
    "5.0": [2, 2, 2, 2, 2],
    "6.0": [3, 2, 2, 2],
    "7.0": [1, 2, 2, 1],
    "8.0": [1, 1, 1, 1]
  };
  for (const row of mathematics.officialTosRows) {
    assert.deepEqual(
      row.subtopics.map(child => child.itemCount),
      expectedMathSubtopicItems[row.id],
      "Mathematics item counts must match the printed PRC TOS rows for " + row.id
    );
  }
  const economicsHeading = mathematics.officialTosRows.find(row => row.id === "3.0")
    .subtopics.find(child => child.id === "3.1");
  assert.equal(economicsHeading.itemCount, undefined, "3.1 is a heading, not an item-bearing row.");
});


test("Machine Design row-level cognitive allocations reconcile to the official section totals", () => {
  const section = inventory.sections.find(candidate => candidate.id === "machine-design");
  const categories = ["knowledge", "comprehension", "application", "analysis", "synthesis", "evaluation"];
  assert.equal(section.cognitiveAllocationAudit.status, "normalized");
  assert.equal(section.cognitiveAllocationAudit.normalizedItemBearingRows, 32);
  const totals = Object.fromEntries(categories.map(category => [category, 0]));
  let rowCount = 0;
  for (const group of section.officialTosRows) {
    const rows = group.subtopics.length ? group.subtopics : [group];
    for (const row of rows) {
      assert.ok(row.cognitiveDistribution, section.id + "/" + row.id + " must retain its printed cognitive allocation");
      assert.deepEqual(Object.keys(row.cognitiveDistribution), categories);
      assert.equal(
        Object.values(row.cognitiveDistribution).reduce((sum, value) => sum + value, 0),
        row.itemCount,
        section.id + "/" + row.id + " cognitive allocation must equal its printed item count"
      );
      for (const category of categories) totals[category] += row.cognitiveDistribution[category];
      rowCount += 1;
    }
  }
  assert.equal(rowCount, 32);
  assert.deepEqual(totals, section.cognitiveDistribution);
});

test("Mathematics row-level cognitive allocations reconcile to rendered PRC page 10", () => {
  const section = inventory.sections.find(candidate => candidate.id === "mathematics");
  const categories = ["knowledge", "comprehension", "application", "analysis", "synthesis", "evaluation"];
  const distribution = values => Object.fromEntries(categories.map((category, index) => [category, values[index]]));
  const expectedGroups = {
    "1.0": [6, 13, 7, 6, 0, 0],
    "2.0": [3, 2, 4, 3, 0, 0],
    "3.0": [8, 2, 3, 2, 0, 0],
    "4.0": [4, 2, 4, 2, 0, 0],
    "5.0": [4, 0, 6, 0, 0, 0],
    "6.0": [1, 0, 4, 4, 0, 0],
    "7.0": [1, 2, 2, 1, 0, 0],
    "8.0": [1, 1, 1, 1, 0, 0]
  };
  const expectedRows = {"1.1":[1,1,1,1,0,0],"1.2":[1,1,1,1,0,0],"1.3":[1,2,1,1,0,0],"1.4":[0,2,0,1,0,0],"1.5":[1,2,0,1,0,0],"1.6":[0,1,0,1,0,0],"1.7":[0,1,2,0,0,0],"1.8":[1,1,2,0,0,0],"1.9":[1,2,0,0,0,0],"2.1":[1,1,0,2,0,0],"2.2":[0,0,1,1,0,0],"2.3":[1,0,1,0,0,0],"2.4":[1,1,2,0,0,0],"3.1.1":[1,0,1,1,0,0],"3.1.2":[1,0,0,0,0,0],"3.1.3":[1,0,1,1,0,0],"3.1.4":[1,1,0,0,0,0],"3.1.5":[1,1,0,0,0,0],"3.2":[1,0,0,0,0,0],"3.3":[1,0,0,0,0,0],"3.4":[1,0,0,0,0,0],"3.5":[0,0,1,0,0,0],"4.1":[2,1,2,1,0,0],"4.2":[1,0,0,0,0,0],"4.3":[1,1,0,0,0,0],"4.4":[0,0,2,1,0,0],"5.1":[2,0,0,0,0,0],"5.2":[2,0,0,0,0,0],"5.3":[0,0,2,0,0,0],"5.4":[0,0,2,0,0,0],"5.5":[0,0,2,0,0,0],"6.1":[1,0,1,1,0,0],"6.2":[0,0,1,1,0,0],"6.3":[0,0,1,1,0,0],"6.4":[0,0,1,1,0,0],"7.1":[1,0,0,0,0,0],"7.2":[0,2,0,0,0,0],"7.3":[0,0,2,0,0,0],"7.4":[0,0,0,1,0,0],"8.1":[1,0,0,0,0,0],"8.2":[0,1,0,0,0,0],"8.3":[0,0,1,0,0,0],"8.4":[0,0,0,1,0,0]};
  assert.equal(section.cognitiveAllocationAudit.status, "normalized");
  assert.equal(section.cognitiveAllocationAudit.normalizedItemBearingRows, 43);
  assert.deepEqual(section.cognitiveAllocationAudit.sourcePages, [10]);
  const sectionTotals = Object.fromEntries(categories.map(category => [category, 0]));
  let rowCount = 0;
  for (const group of section.officialTosRows) {
    assert.deepEqual(group.cognitiveDistribution, distribution(expectedGroups[group.id]));
    const groupTotals = Object.fromEntries(categories.map(category => [category, 0]));
    for (const row of group.subtopics) {
      if (row.itemCount === undefined) {
        assert.equal(row.cognitiveDistribution, undefined, "Non-item heading rows must not receive cognitive allocations.");
        continue;
      }
      assert.deepEqual(row.cognitiveDistribution, distribution(expectedRows[row.id]), section.id + "/" + row.id);
      assert.equal(
        Object.values(row.cognitiveDistribution).reduce((sum, value) => sum + value, 0),
        row.itemCount,
        section.id + "/" + row.id + " cognitive allocation must equal its printed item count"
      );
      for (const category of categories) {
        groupTotals[category] += row.cognitiveDistribution[category];
        sectionTotals[category] += row.cognitiveDistribution[category];
      }
      rowCount += 1;
    }
    assert.deepEqual(groupTotals, group.cognitiveDistribution, section.id + "/" + group.id + " group summary must reconcile to its rows");
  }
  assert.equal(rowCount, 43);
  assert.deepEqual(sectionTotals, section.cognitiveDistribution);
});

test("Power Plant aggregate cognitive discrepancies remain explicit after page-rendered review", () => {
  const section = inventory.sections.find(candidate => candidate.id === "power-plant");
  const audit = section.cognitiveAllocationAudit;
  assert.equal(audit.status, "not-normalized");
  assert.equal(audit.normalizedItemBearingRows, 0);
  assert.deepEqual(audit.sourcePages, [6, 7, 8, 9]);
  assert.deepEqual(audit.unresolvedSummaryRows, ["6.0", "overall"]);
  assert.equal(audit.aggregateDiscrepancy.printedGroupItemTotal, 100);
  assert.equal(audit.aggregateDiscrepancy.printedGroupCognitiveTotal, 99);
  assert.deepEqual(audit.aggregateDiscrepancy.printedGroupCognitiveTotals, {
    knowledge: 13, comprehension: 34, application: 36, analysis: 13, synthesis: 1, evaluation: 2
  });
  assert.equal(audit.aggregateDiscrepancy.overallItemTotal, 100);
  assert.equal(audit.aggregateDiscrepancy.overallCognitiveTotal, 100);
  assert.deepEqual(audit.aggregateDiscrepancy.overallCognitiveTotals, section.cognitiveDistribution);
  assert.deepEqual(audit.aggregateDiscrepancy.section6, {
    printedItemCount: 18, printedCognitiveTotal: 17, printedEvaluationItems: 1, visibleSubtopicEvaluationItems: 2
  });
  assert.match(audit.note, /rendered official PRC PDF pages 6–9/i);
  assert.deepEqual(audit.aggregateDiscrepancy.overallVsGroupSummaryDelta, { knowledge: 0, comprehension: 0, application: -1, analysis: 1, synthesis: 0, evaluation: 1 });
  assert.match(audit.note, /rather than moving an item between Application and Analysis/i);
  for (const group of section.officialTosRows) {
    assert.equal(group.cognitiveDistribution, undefined);
    for (const row of group.subtopics) assert.equal(row.cognitiveDistribution, undefined);
  }
});


test("PRC competency knowledge-assessment matrix covers all 27 group-scoped competencies without upgrading candidates", () => {
  const matrix = inventory.competencyKnowledgeAssessmentMatrix;
  assert.equal(matrix.length, 27);
  const keys = matrix.map(row => row.groupId + "::" + row.competencyId);
  assert.equal(new Set(keys).size, 27);
  assert.equal(inventory.endToEndEvidenceMatrixSummary.prcReviewedDirectTopicToTosLinks, 9);
  assert.equal(inventory.endToEndEvidenceMatrixSummary.prcDirectMcqBankLinks, 0);
  assert.equal(inventory.endToEndEvidenceMatrixSummary.prcCompetenciesWithLearnerEvidence, 0);
  for (const row of matrix) {
    assert.equal(row.coverageStatus, "not-validated");
    assert.equal(row.learnerEvidenceStatus, "not-traced");
    assert.equal(row.candidateGeneratedProblemTopicIds.length + row.candidateMcqBankIds.length, row.candidateContentIds.length);
    assert.ok(row.directTopicToTosSubtopicLinks.length <= row.candidateGeneratedProblemTopicIds.length);
    for (const link of row.directTopicToTosSubtopicLinks) {
      assert.ok(row.candidateGeneratedProblemTopicIds.includes(link.contentId));
    }
    assert.ok(row.directMcqBankIds.length === 0);
    for (const candidate of row.candidateTosSubtopicRefs) {
      assert.equal(candidate.mappingStatus, "candidate-not-validated");
    }
  }
  const machineDesign = matrix.find(row => row.groupId === "prc-machine-design-materials-shop-practice" && row.competencyId === "machine-design");
  assert.equal(machineDesign.knowledgeStatus, "reviewed-direct-topic-to-tos-subtopic-link");
  assert.deepEqual(machineDesign.directTopicToTosSubtopicLinks.map(row => [row.contentId, row.tosGroupId, row.tosRowId]), [
    ["springs_cantilever_leaf", "2.0", "2.11"],
    ["springs_helical_coil", "2.0", "2.11"],
    ["spur_gears", "2.0", "2.15"],
    ["helical_gears", "2.0", "2.16"],
    ["bevel_gears", "2.0", "2.17"],
    ["keys_shaft_keys", "2.0", "2.13"],
    ["pv_thin_walled_cylinders", "2.0", "2.21"],
    ["shafting_rigidity_torsion", "2.0", "2.12"]
  ]);
  assert.deepEqual(machineDesign.oracleTestPaths, ["test/gear_independent_oracle_test.js", "test/mechanical_topics_test.js", "test/pressure_vessel_system_test.js"]);
  assert.equal(machineDesign.softwareVerificationStatus, "independent-physical-oracle-path-inventoried");
  const brayton = matrix.find(row => row.groupId === "prc-power-plant-engineering" && row.competencyId === "power-plant-design");
  assert.equal(brayton.knowledgeStatus, "reviewed-direct-topic-to-tos-subtopic-link");
  assert.deepEqual(brayton.directTopicToTosSubtopicLinks.map(row => [row.tosGroupId, row.tosRowId]), [["2.0", "2.2"]]);
  assert.equal(brayton.assessmentStatus, "related-mcq-bank-candidates-not-validated");
  const mathematicsThermo = matrix.find(row => row.groupId === "prc-mathematics-economics-basic-sciences" && row.competencyId === "thermodynamics");
  assert.equal(mathematicsThermo.directTopicToTosSubtopicLinks.length, 0);
  assert.equal(mathematicsThermo.candidateGeneratedProblemTopicIds.includes("powerplant_design_brayton_ideal"), false);
  assert.equal(mathematicsThermo.knowledgeStatus, mathematicsThermo.candidateGeneratedProblemTopicIds.length
    ? "course-mediated-topic-candidates-not-validated"
    : "no-generated-topic-candidate");
});

test("CHED outcome evidence matrix covers all twelve outcomes without mistaking Annex II progression for attainment", () => {
  const matrix = inventory.chedOutcomeEvidenceMatrix;
  assert.equal(matrix.length, 12);
  assert.deepEqual(matrix.map(row => row.outcomeId), [
    "ched-bsme-po-a", "ched-bsme-po-b", "ched-bsme-po-c", "ched-bsme-po-d",
    "ched-bsme-po-e", "ched-bsme-po-f", "ched-bsme-po-g", "ched-bsme-po-h",
    "ched-bsme-po-i", "ched-bsme-po-j", "ched-bsme-po-k", "ched-bsme-po-l"
  ]);
  assert.equal(inventory.endToEndEvidenceMatrixSummary.chedDirectKnowledgeContentLinks, 0);
  assert.equal(inventory.endToEndEvidenceMatrixSummary.chedDirectAssessmentLinks, 0);
  assert.equal(inventory.endToEndEvidenceMatrixSummary.chedOutcomesWithLearnerEvidence, 0);
  for (const row of matrix) {
    assert.equal(row.coverageStatus, "unmapped");
    assert.equal(row.learnerEvidenceStatus, "not-traced");
    assert.deepEqual(row.directKnowledgeContentLinks, []);
    assert.deepEqual(row.directAssessmentLinks, []);
    assert.ok(row.courseMappingRows.length > 0);
  }
  const ethics = matrix.find(row => row.outcomeId === "ched-bsme-po-f");
  assert.deepEqual(ethics.candidateContentIds, []);
  const design = matrix.find(row => row.outcomeId === "ched-bsme-po-c");
  assert.ok(design.candidateGeneratedProblemTopicIds.length > 0);
  assert.equal(design.coverageStatus, "unmapped");
  assert.ok(matrix.some(row => row.annexIISourceProgressionCounts.unresolvedSourceAnomaly > 0));
});

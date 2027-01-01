import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const catalog = JSON.parse(readFileSync(
  new URL("../src/curriculum/catalog.json", import.meta.url),
  "utf8"
));

const groups = new Map(catalog.licensure.examinationGroups.map(group => [group.id, group]));

test("PRC MELE subject source weights preserve raw section totals and source discrepancies", () => {
  const machine = groups.get("prc-machine-design-materials-shop-practice");
  const mathematics = groups.get("prc-mathematics-economics-basic-sciences");
  const powerPlant = groups.get("prc-power-plant-engineering");
  assert.ok(machine && mathematics && powerPlant);

  assert.deepEqual(
    machine.tosSourceTotals.sourceSections.map(section => [section.id, section.sourceWeightPercent]),
    [
      ["kinematics", 2.38],
      ["machine-design", 25],
      ["shop-machinery", 0.96],
      ["shop-practice", 0.96]
    ]
  );
  assert.equal(machine.tosSourceTotals.sourceWeightColumnTotal, 30);
  assert.deepEqual(machine.tosSourceTotals.sourceWeightReconciliation, {
    status: "source-discrepancy",
    subjectWeightPercent: 30,
    sectionRowsTotalPercent: 29.3,
    sectionRowsDifferenceFromSubjectPercent: -0.7,
    topicRowsTotalPercent: 30.72,
    topicRowsDifferenceFromSubjectPercent: 0.72,
    topicRowScope: "1.1-1.3 Kinematics; 2.1-2.27 Machine Design; 3.0 Shop Machinery; 4.0 Shop Practice",
    note: machine.tosSourceTotals.sourceWeightReconciliation.note
  });
  assert.match(machine.tosSourceTotals.sourceWeightReconciliation.note, /do not normalize/i);
  assert.equal(
    mathematics.tosSourceTotals.sourceSections.reduce((sum, section) => sum + section.sourceWeightPercent, 0),
    mathematics.tosSourceTotals.sourceWeightColumnTotal
  );
  assert.equal(
    powerPlant.tosSourceTotals.sourceSections.reduce((sum, section) => sum + section.sourceWeightPercent, 0),
    powerPlant.tosSourceTotals.sourceWeightColumnTotal
  );
});

test("PRC MELE raw cognitive columns and published difficulty summaries remain distinct", () => {
  const powerPlant = groups.get("prc-power-plant-engineering");
  assert.ok(powerPlant);
  assert.deepEqual(powerPlant.tosSourceTotals.classificationColumnTotals, {
    knowledge: 13,
    comprehension: 34,
    application: 35,
    analysis: 14,
    synthesis: 1,
    evaluation: 3
  });
  assert.deepEqual(powerPlant.tosSourceTotals.difficultySummary, {
    easy: 54,
    moderate: 36,
    difficult: 10
  });
  assert.equal(powerPlant.tosSourceTotals.difficultyReconciliation.status, "source-discrepancy");
});


test("PRC Machine Design duplicate source titles remain explicit and are not deduplicated", () => {
  const machine = groups.get("prc-machine-design-materials-shop-practice");
  assert.ok(machine);
  assert.deepEqual(machine.tosSourceTotals.sourceAnomalies, [{
    type: "duplicate-source-title",
    sourceCodes: ["2.8", "2.14"],
    sourceTitle: "Journal and Plane-Surface Bearings",
    note: "The official Annex A-3 prints this title at both 2.8 and 2.14. Preserve both source rows as distinct entries; do not silently deduplicate."
  }]);
});


test("PRC Machine Design topic rows preserve all 100 items, cognitive allocations, and raw weights", () => {
  const machine = groups.get("prc-machine-design-materials-shop-practice");
  const totals = machine.tosSourceTotals;
  const rows = totals.sourceTopicRows;
  const round2 = value => Math.round(value * 100) / 100;
  assert.equal(rows.length, 32);
  assert.equal(new Set(rows.map(row => row.sourceCode)).size, rows.length);
  assert.ok(rows.every(row => totals.sourceSections.some(section => section.id === row.parentSectionId)));
  assert.equal(rows.reduce((sum, row) => sum + row.itemCount, 0), 100);
  assert.equal(round2(rows.reduce((sum, row) => sum + row.weightPercent, 0)), 30.72);
  const cognitive = Object.fromEntries(Object.keys(totals.classificationColumnTotals).map(key => [
    key, rows.reduce((sum, row) => sum + row.classificationCounts[key], 0)
  ]));
  assert.deepEqual(cognitive, totals.classificationColumnTotals);
  assert.equal(rows.filter(row => row.sourceTitle === "Journal and Plane-Surface Bearings").length, 2);
  assert.equal(round2(rows.reduce((sum, row) => sum + row.weightPercent, 0)), totals.sourceWeightReconciliation.topicRowsTotalPercent);
  assert.equal(
    round2(totals.sourceSections.reduce((sum, section) => sum + section.sourceWeightPercent, 0)),
    totals.sourceWeightReconciliation.sectionRowsTotalPercent
  );
});


test("PRC Mathematics topic rows preserve the complete 100-item allocation and expose the Analytic Geometry discrepancy", () => {
  const math = groups.get("prc-mathematics-economics-basic-sciences");
  const totals = math.tosSourceTotals;
  const rows = totals.sourceTopicRows;
  const round2 = value => Math.round(value * 100) / 100;
  assert.equal(rows.length, 43);
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  assert.ok(rows.every(row => totals.sourceSections.some(section => section.id === row.parentSectionId)));
  assert.equal(rows.reduce((sum, row) => sum + row.itemCount, 0), 100);
  assert.equal(round2(rows.reduce((sum, row) => sum + row.weightPercent, 0)), 100);
  const cognitive = Object.fromEntries(Object.keys(totals.classificationColumnTotals).map(key => [
    key, rows.reduce((sum, row) => sum + row.classificationCounts[key], 0)
  ]));
  assert.deepEqual(cognitive, totals.sourceClassificationReconciliation.topicRowsTotals);
  const sectionCognitive = Object.fromEntries(Object.keys(totals.classificationColumnTotals).map(key => [
    key, totals.sourceSections.reduce((sum, section) => sum + section.classificationCounts[key], 0)
  ]));
  assert.deepEqual(sectionCognitive, totals.sourceClassificationReconciliation.sectionRowsTotals);
  assert.deepEqual(totals.sourceClassificationReconciliation.printedSubjectTotals, totals.classificationColumnTotals);
  assert.equal(totals.sourceClassificationReconciliation.status, "source-discrepancy");
  assert.equal(totals.sourceWeightReconciliation.status, "matches");
  assert.equal(totals.sourceAnomalies[0].sourceSectionId, "analytic-geometry");
});


test("PRC Power Plant topic rows preserve 100 items and all three classification source layers", () => {
  const powerPlant = groups.get("prc-power-plant-engineering");
  const totals = powerPlant.tosSourceTotals;
  const rows = totals.sourceTopicRows;
  const round2 = value => Math.round(value * 100) / 100;
  assert.equal(rows.length, 46);
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  assert.ok(rows.every(row => totals.sourceSections.some(section => section.id === row.parentSectionId)));
  assert.equal(rows.reduce((sum, row) => sum + row.itemCount, 0), 100);
  assert.equal(round2(rows.reduce((sum, row) => sum + row.weightPercent, 0)), 34.96);
  const topicCognitive = Object.fromEntries(Object.keys(totals.classificationColumnTotals).map(key => [
    key, rows.reduce((sum, row) => sum + row.classificationCounts[key], 0)
  ]));
  assert.deepEqual(topicCognitive, totals.sourceClassificationReconciliation.topicRowsTotals);
  const sectionCognitive = Object.fromEntries(Object.keys(totals.classificationColumnTotals).map(key => [
    key, totals.sourceSections.reduce((sum, section) => sum + section.classificationCounts[key], 0)
  ]));
  assert.deepEqual(sectionCognitive, totals.sourceClassificationReconciliation.sectionRowsTotals);
  assert.deepEqual(totals.sourceClassificationReconciliation.printedSubjectTotals, totals.classificationColumnTotals);
  assert.equal(totals.sourceWeightReconciliation.sectionRowsTotalPercent, 35);
  assert.equal(totals.sourceWeightReconciliation.topicRowsTotalPercent, 34.96);
  assert.equal(totals.sourceClassificationReconciliation.status, "source-discrepancy");
  assert.equal(totals.sourceAnomalies.length, 4);
});

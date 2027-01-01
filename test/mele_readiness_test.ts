import test from "node:test";
import assert from "node:assert/strict";
import { computeMeleReadiness } from "@core/mastery/mele_readiness.js";

test("readiness is zero for no evidence", () => {
  const report = computeMeleReadiness([
    { id: "mathematics_circle_general", title: "Circle", mastery: 0.9, hasEvidence: false }
  ]);
  const subject = report.subjects.find(item => item.id === "prc-mathematics-economics-basic-sciences")!;
  assert.equal(subject.topicsWithEvidence, 0);
  assert.equal(subject.coverage, 0);
  assert.equal(report.readiness, 0);
});

test("readiness rises with evidence and mastery", () => {
  const report = computeMeleReadiness([
    { id: "mathematics_circle_general", title: "Circle", mastery: 1, hasEvidence: true },
    { id: "mathematics_measurement_uncertainty", title: "Uncertainty", mastery: 0.5, hasEvidence: true }
  ]);
  assert.ok(report.readiness > 0);
  assert.ok(report.nextTopics.length > 0);
});

test("next topics are the lowest-mastery ones first", () => {
  const report = computeMeleReadiness([
    { id: "mathematics_circle_general", title: "Circle", mastery: 0.2, hasEvidence: true },
    { id: "mathematics_measurement_uncertainty", title: "Uncertainty", mastery: 0.9, hasEvidence: true }
  ]);
  assert.equal(report.nextTopics[0], "mathematics_circle_general");
});
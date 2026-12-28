import test from "node:test";
import assert from "node:assert/strict";
import {
  formatLearnerEvidenceIntegrityWarning,
  renderLearnerEvidenceIntegrityWarning
} from "../src/ui/learner_evidence_integrity_warning.js";

test("integrity warning is absent when all persisted evidence snapshots are valid", () => {
  assert.equal(formatLearnerEvidenceIntegrityWarning([]), null);
  assert.equal(formatLearnerEvidenceIntegrityWarning(["", "  "]), null);
});

test("integrity warning deduplicates issues and explicitly preserves local data", () => {
  const message = formatLearnerEvidenceIntegrityWarning([
    "Formula history failed validation.",
    "Formula history failed validation.",
    "Unit history failed validation."
  ]);
  assert.ok(message);
  assert.match(message, /temporarily read-only/);
  assert.match(message, /original local data has been preserved/);
  assert.match(message, /Do not clear site data/);
  assert.equal(message.match(/Formula history failed validation\./g)?.length, 1);
  assert.match(message, /Unit history failed validation\./);
});

test("warning renderer exposes the failure through the alert element and clears it after recovery", () => {
  const element = { hidden: true, textContent: "" };
  renderLearnerEvidenceIntegrityWarning(element, ["Saved MCQ history failed validation."]);
  assert.equal(element.hidden, false);
  assert.match(element.textContent, /Saved MCQ history failed validation/);
  renderLearnerEvidenceIntegrityWarning(element, []);
  assert.equal(element.hidden, true);
  assert.equal(element.textContent, "");
});
